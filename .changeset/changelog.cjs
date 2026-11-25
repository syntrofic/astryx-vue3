// Copyright (c) Meta Platforms, Inc. and affiliates.

const {parseEntry, renderReleaseLine} = require('../scripts/release/changeset-entry-format.cjs');

async function getReleaseLine({summary}) {
  return renderReleaseLine(parseEntry(summary));
}

async function getDependencyReleaseLine() {
  return '';
}

module.exports = {getReleaseLine, getDependencyReleaseLine};
