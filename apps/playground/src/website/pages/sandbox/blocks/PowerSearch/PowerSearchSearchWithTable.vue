<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {computed, defineComponent, h, ref} from 'vue';
import {PowerSearch, Table, VStack, proportional, usePowerSearchConfig, type PowerSearchFilter, type TableColumn} from '@syntrofic/core';
import {pixel} from '@syntrofic/core/Table';

const genreValues = [
    { value: 'sci-fi', label: 'Science Fiction' },
    { value: 'fantasy', label: 'Fantasy' },
    { value: 'non-fiction', label: 'Non-Fiction' },
    { value: 'romance', label: 'Romance' },
    { value: 'mystery', label: 'Mystery' },
];
const fieldDefs = [
    { key: 'title', type: 'string', label: 'Title' },
    { key: 'author', type: 'string', label: 'Author' },
    { key: 'year', type: 'number', label: 'Publication Year' },
    { key: 'genre', type: 'enum', label: 'Genre', enumValues: genreValues },
] as const;
interface Book extends Record<string, unknown> {
    id: string;
    title: string;
    author: string;
    year: number;
    genre: string;
}
const books: Book[] = [
    {
        id: '1',
        title: 'Dune',
        author: 'Frank Herbert',
        year: 1965,
        genre: 'sci-fi',
    },
    {
        id: '2',
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        year: 1813,
        genre: 'romance',
    },
    {
        id: '3',
        title: '1984',
        author: 'George Orwell',
        year: 1949,
        genre: 'sci-fi',
    },
    {
        id: '4',
        title: 'The Hobbit',
        author: 'J.R.R. Tolkien',
        year: 1937,
        genre: 'fantasy',
    },
    {
        id: '5',
        title: 'Sapiens',
        author: 'Yuval Noah Harari',
        year: 2011,
        genre: 'non-fiction',
    },
];
const columns: TableColumn<Book>[] = [
    { key: 'title', header: 'Title', width: proportional(2) },
    { key: 'author', header: 'Author', width: proportional(2) },
    { key: 'year', header: 'Year', width: pixel(100) },
    {
        key: 'genre',
        header: 'Genre',
        width: pixel(140),
        renderCell: (book: Book) => genreValues.find(g => g.value === book.genre)?.label ?? book.genre,
    },
];
export default defineComponent({
  name: "PowerSearchSearchWithTable",
  setup() {
    const filters = ref<PowerSearchFilter[]>([]);
    const search = usePowerSearchConfig(fieldDefs, 'Books');
    const filteredBooks = computed(() => search.value.applyFilters(filters.value, books));
    return () => (h("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 500px)' } }, [h(VStack, { gap: 4 }, { default: () => [
                h(PowerSearch, {
                    config: search.value.config,
                    filters: filters.value,
                    onChange: (next: ReadonlyArray<PowerSearchFilter>) => { filters.value = [...next]; },
                    placeholder: "Filter books by title, author, year, genre...",
                    resultCount: filteredBooks.value.length
                }),
                h(Table, {
                    data: filteredBooks.value,
                    columns: columns,
                    idKey: "id",
                    hasHover: true
                })
            ] })]));
  },
});
</script>
