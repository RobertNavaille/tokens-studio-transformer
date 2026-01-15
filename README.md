# Tokens Studio Transformer

This tool takes a ZIP export from the [Tokens Studio for Figma](https://tokens.studio/) plugin and generates flattened JSON files for each theme, with all references resolved.

It uses [Style Dictionary](https://amzn.github.io/style-dictionary/) and [@tokens-studio/sd-transforms](https://www.npmjs.com/package/@tokens-studio/sd-transforms) to correctly resolve tokens, including math operations, colors modification, and alias resolution.

## Prerequisites

- Node.js (v18 or higher recommended)

## Installation

1. Clone this repository or download the files.
2. Install dependencies:
   ```bash
   npm install
   ```

## Usage

1. **Export from Figma**:
   - Open Tokens Studio in Figma.
   - Go to **Settings** > **Sync providers** or manual export.
   - Ensure you selected **JSON (Multiple Files)** content.
   - If using the "Export to File/ZIP" feature, download the ZIP file.
   - **Crucial**: Ensure your export includes `$themes.json` (Themes configuration).

2. **Place the file**:
   - Rename your exported zip file to `tokens.zip`.
   - Place `tokens.zip` in the root directory of this project.

3. **Run the script**:
   ```bash
   npm run build
   ```

4. **Get the output**:
   - The verified, resolved, and flattened JSON files will be in the `output/` directory, named after your themes (e.g., `Light.json`, `Dark.json`).

## How it works

1. Extracts the ZIP file to a temporary directory.
2. Reads `$themes.json` to identify theme groups.
3. **Multi-dimensional Support**:
   - It detects if you have a "Components" group and corresponding "Framework" groups (matching names).
   - It automatically generates combinations (permutations) of these themes to ensure references are resolved correctly (e.g., `Framework 1` components + `Theme 1` values).
4. Reads `$metadata.json` (if present) to determine the correct order of token sets.
5. Runs Style Dictionary for each generated configuration:
   - Applies the `@tokens-studio/sd-transforms` (reference resolution, color modifiers, etc.).
   - Outputs a flat JSON file where keys are the token names and values are the final resolved values.

## Troubleshooting

- **Reference Errors**: If you see errors about unresolved references, ensure that all necessary token sets are included in the theme or that the multi-dimensional logic is correctly combining your themes.

## Customization

You can modify `index.js` to change the output format or add different platforms (e.g., CSS variables, Android XML).
