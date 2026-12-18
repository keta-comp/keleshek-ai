import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  // `.cache` — `verify:i18n` ning vaqtinchalik bundle chiqindisi.
  // `local-stack/tmp-*` — `.gitignore`dagi lokal zaxira nusxalar (repo'ga kirmaydi).
  { ignores: ['dist', '.cache', 'local-stack/tmp-*', '**/.expo/**'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  {
    /* UI to'plamlari: shadcn primitivlari va admin `ui.tsx` ataylab
       komponent + yordamchi eksportlarni bitta faylda ushlaydi (12 joy
       shu bir fayldan oladi). Bu qoida faylni bo'lishni maslahat beradi,
       lekin bunday kit fayllarida Fast Refresh baribir butun fayl bilan
       ishlaydi — ogohlantirish foydasiz shovqin bo'ladi. */
    files: ['src/components/ui/**/*.tsx', 'src/components/admin/ui.tsx'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  }
);
