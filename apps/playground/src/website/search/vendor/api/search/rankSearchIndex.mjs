// Copyright (c) Meta Platforms, Inc. and affiliates.
// Browser adaptation of packages/cli/api/search/search-index.mjs ranking half.
// The gather/export half stays server-side; this ranks the immutable snapshot.

import {runTree} from '../../foundation/route/route.mjs';
import {ERROR_CODES} from '../../foundation/response/error-codes.mjs';
import {AstryxError} from '../error.mjs';
import {checkSearchArgs} from './_result.mjs';
import {SEARCH_TREE} from './tree.mjs';
import {searchView} from './_named-keywords.mjs';

import cards from './_cards.json' with {type: 'json'};
import router from './tree.weights.json' with {type: 'json'};
import main from './_main-searcher.weights.json' with {type: 'json'};
import doc from './_doc-searcher.weights.json' with {type: 'json'};
import template from './_template-searcher.weights.json' with {type: 'json'};
import pickerWeights from '../build/blocks/blocks.weights.json' with {type: 'json'};

const CLI_VERSION = '0.7.17';
const DISPLAY_FIELD = '_displayDescription';

let searchData = null;
function loadSearchData() {
  if (!searchData) {
    searchData = {
      cards,
      router,
      main,
      doc,
      template,
      get picker() {
        return pickerWeights;
      },
    };
  }
  return searchData;
}

function coreFlags(list, type) {
  const missing = list.length > 0 && list.every(index => typeof index.coreSkipped === 'string');
  if (!missing) {
    return {searchedComponents: type == null || type === 'component' || type === 'hook' || type === 'template', coreSkipped: null};
  }
  const coreSkipped = type == null || type === 'doc' || type === 'theme' ? list[0].coreSkipped : null;
  if (type === 'component' || type === 'hook' || type === 'template') {
    throw new AstryxError(list[0].coreSkipped, undefined, list[0].coreSkippedCode ?? ERROR_CODES.ERR_CORE_NOT_FOUND);
  }
  return {searchedComponents: type === 'component', coreSkipped};
}

function withDisplayDescriptions(response, candidates) {
  const key = (domain, pkg, name) => `${domain}\u0000${pkg}\u0000${name}`;
  const display = new Map();
  for (const candidate of candidates) {
    if ((candidate.domain === 'component' || candidate.domain === 'template') && typeof candidate[DISPLAY_FIELD] === 'string') {
      display.set(key(candidate.domain, candidate._package, candidate._resultName ?? candidate.name), candidate[DISPLAY_FIELD]);
    }
  }
  if (display.size === 0) return response;
  return {
    ...response,
    data: {
      ...response.data,
      results: response.data.results.map(result => {
        const text = display.get(key(result.domain, result.package, result.name));
        return text == null ? result : {...result, description: text};
      }),
    },
  };
}

/** Exact upstream rankSearchIndex semantics for the pinned CLI snapshot. */
export async function rankSearchIndex(query, indexes, options = {}) {
  checkSearchArgs(query, options);
  const list = Array.isArray(indexes) ? indexes : [indexes];
  const all = [];
  for (const index of list) {
    if (index == null || !Array.isArray(index.candidates)) {
      throw new AstryxError('A search index is {version, candidates}, as exportSearchIndex() returns it.', undefined, ERROR_CODES.ERR_INVALID_ARGUMENT);
    }
    if (index.version !== CLI_VERSION) {
      throw new AstryxError(`This search index was made by CLI ${index.version}; this is CLI ${CLI_VERSION}. Make it again with this version's exportSearchIndex().`, undefined, ERROR_CODES.ERR_INVALID_ARGUMENT);
    }
    all.push(...index.candidates);
  }
  const {type} = options;
  const viewed = searchView({
    all,
    components: all.filter(candidate => candidate.domain === 'component'),
  });
  const view = viewed.all;
  const wanted = type == null ? view : view.filter(candidate => candidate.domain === type);
  const {searchedComponents, coreSkipped} = coreFlags(list, type);
  const response = await runTree(
    SEARCH_TREE,
    {query, options: {type, limit: options.limit}},
    {
      all: wanted,
      components: wanted.filter(candidate => candidate.domain === 'component'),
      searchedComponents,
      outside: false,
      coreSkipped,
      coreSkippedCode: null,
      ownEvidence: viewed.ownEvidence,
      data: loadSearchData(),
    },
  );
  return withDisplayDescriptions(response, wanted);
}
