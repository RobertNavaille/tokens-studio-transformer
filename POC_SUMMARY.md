# Tokens Studio Transformation Pipeline - POC Summary

## Overview
This Proof of Concept (POC) demonstrates an automated pipeline for transforming design tokens exported from **Tokens Studio for Figma** into consumption-ready, flattened JSON theme files. It bridges the gap between design complexity and engineering implementation.

## Problem Solved
Designers using Tokens Studio utilize advanced features that raw JSON exports do not resolve by default:
- **Cross-File References**: Tokens referencing other tokens across different sets (e.g., `{button.bg}` -> `{brand.primary}`).
- **Multi-dimensional Models**: Separating semantic definitions (Components) from primitive values (Themes/Modes).
- **Calculated Values**: Math operations and color modifiers (e.g., `lighten({primary}, 10%)`).

This POC resolves these complexities into simple key-value pairs that any application can consume.

## Architecture

1.  **Input Handling**:
    - Accepts standard `tokens.zip` exports from Tokens Studio.
    - Parses `$themes.json` to understand the token architecture.

2.  **Intelligent Configuration**:
    - The script (`index.js`) dynamically analyzes theme groups.
    - **Automatic Permutation**: It detects when themes are split (e.g., "Components" vs "Frameworks") and automatically generates build configurations for every valid combination (e.g., `Framework 1` + `Theme 1`).

3.  **Transformation Engine**:
    - Built on **Style Dictionary**, the industry standard for token transformation.
    - Integrates **`@tokens-studio/sd-transforms`**: Official middlewares that handle ensuring that specific Tokens Studio syntax (math, alpha composition, etc.) is correctly compiled to CSS/JSON standard values.

4.  **Output**:
    - Generates clean, flattened JSON files per theme.
    - Example: `Framework 1-Theme 1.json`.
    - All values are resolved to their final representation (HEX codes, pixels, etc.).

## Technical Stack
- **Node.js**: Runtime environment.
- **Style Dictionary**: Build system.
- **fs-extra / adm-zip**: File system and extraction utilities.

## Recommendation for Production
To productionize this POC, the Engineering team should consider:
1.  **CI/CD Integration**: Trigger this build script via GitHub Actions whenever the design token repository is updated.
2.  **Output Formats**: Extend the `StyleDictionary` config to output CSS Variables (`:root`), SCSS, or iOS/Android native formats in addition to JSON.
3.  **Type Safety**: Auto-generate TypeScript interfaces based on the flat token structure to ensure type safety in the application.
