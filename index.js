import fs from 'fs-extra';
import path from 'path';
import AdmZip from 'adm-zip';
import { fileURLToPath } from 'url';
import StyleDictionary from 'style-dictionary';
import { register } from '@tokens-studio/sd-transforms';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuration
const INPUT_ZIP = 'tokens.zip'; // The user can change this or pass as arg
const TEMP_DIR = path.join(__dirname, 'temp');
const OUTPUT_DIR = path.join(__dirname, 'output');

// Register tokens-studio transforms
register(StyleDictionary);

// Register custom format for flattened output
StyleDictionary.registerFormat({
  name: 'json/flat',
  format: ({ dictionary }) => {
    const flat = {};
    dictionary.allTokens.forEach((token) => {
      flat[token.name] = token.value;
    });
    return JSON.stringify(flat, null, 2);
  },
});

/**
 * Main function to process the tokens
 */
async function processTokens() {
  try {
    // 1. cleanup and setup directories
    await fs.remove(TEMP_DIR);
    await fs.remove(OUTPUT_DIR);
    await fs.ensureDir(TEMP_DIR);
    await fs.ensureDir(OUTPUT_DIR);

    // Check if zip exists
    if (!fs.existsSync(INPUT_ZIP)) {
      console.error(`Error: Input file '${INPUT_ZIP}' not found.`);
      console.log('Please place your Tokens Studio export zip file in the root directory and name it "tokens.zip"');
      return;
    }

    console.log(`Extracting ${INPUT_ZIP}...`);
    const zip = new AdmZip(INPUT_ZIP);
    zip.extractAllTo(TEMP_DIR, true);
    
    // 2. Read $themes.json
    const themesPath = path.join(TEMP_DIR, '$themes.json');
    if (!fs.existsSync(themesPath)) {
      throw new Error('$themes.json not found. Ensure this is a valid Tokens Studio export with themes.');
    }

    const themesData = await fs.readJson(themesPath);
    console.log(`Found ${themesData.length} themes to process.`);

    // Read $metadata.json for token set order (optional but recommended)
    let tokenSetOrder = [];
    const metadataPath = path.join(TEMP_DIR, '$metadata.json');
    if (fs.existsSync(metadataPath)) {
      const metadata = await fs.readJson(metadataPath);
      tokenSetOrder = metadata.tokenSetOrder || [];
    }

    // 3. Process themes
    // We need to determine if we should combine themes (multi-dimensional) or process individually.
    // Heuristic: Group themes by 'group'. Check for "Components" group and matching "Framework" groups.
    const groupedThemes = {};
    themesData.forEach(t => {
      if (!groupedThemes[t.group]) groupedThemes[t.group] = [];
      groupedThemes[t.group].push(t);
    });

    const groups = Object.keys(groupedThemes);
    let buildConfigurations = [];

    // Case for the user's specific structure:
    // Group "Components" contains themes that select a Framework.
    // Group "Framework X" contains themes that provide values for that framework.
    if (groupedThemes['Components']) {
      console.log('Detected "Components" group. Generating multi-dimensional theme combinations...');
      
      const componentThemes = groupedThemes['Components'];
      
      componentThemes.forEach(compTheme => {
        // Look for a group that matches the component theme name (e.g. "Framework 1")
        const associatedGroupName = compTheme.name;
        const associatedGroup = groupedThemes[associatedGroupName];
        
        if (associatedGroup) {
          // Cross-join Component Theme with Matching Framework Themes
          associatedGroup.forEach(valTheme => {
            buildConfigurations.push({
              name: `${compTheme.name}-${valTheme.name}`, // e.g., "Framework 1-Theme 1"
              selectedTokenSets: {
                ...compTheme.selectedTokenSets,
                ...valTheme.selectedTokenSets
              }
            });
          });
        } else {
          // If no matching group found, maybe it's standalone or relies on a Global group?
          // For now, treat as standalone but warn if it looks like it needs more.
          // Or check if there are groups NOT 'Components' and NOT matched?
          // Let's just add it as is for fallback.
          buildConfigurations.push(compTheme);
        }
      });
    } else {
      // Fallback: If no "Components" group, maybe just standard multi-dimensional (Cartesian product)?
      // For now, let's process them individually as originally intended, 
      // OR if the user asked for flattening, maybe they want everything?
      // Let's stick to original behavior if "Components" logic doesn't apply,
      // but filtered by the fact that the previous run failed.
      
      // If we blindly process all, we reproduce the error.
      // Let's assume the user might have a single list of composition themes.
      buildConfigurations = themesData;
    }

    console.log(`Generated ${buildConfigurations.length} build configurations.`);

    // (Metadata read above)

    // 4. Process each configuration
    for (const config of buildConfigurations) {
      await generateTheme(config, tokenSetOrder);
    }

    console.log('Processing complete! Output is in the "output" folder.');

  } catch (error) {
    console.error('An error occurred:', error);
  } finally {
    // cleanup
    // await fs.remove(TEMP_DIR);
  }
}

async function generateTheme(theme, tokenSetOrder) {
  console.log(`Processing theme: ${theme.name}`);

  // Determine source files based on selectedTokenSets and order
  // selectedTokenSets is like: { "core": "enabled", "light": "enabled" }
  const selectedSets = Object.keys(theme.selectedTokenSets).filter(
    (set) => theme.selectedTokenSets[set] !== 'disabled'
  );

  // Sort selectedSets based on tokenSetOrder
  if (tokenSetOrder.length > 0) {
    selectedSets.sort((a, b) => {
      const indexA = tokenSetOrder.indexOf(a);
      const indexB = tokenSetOrder.indexOf(b);
      // If not in order list, push to end
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    });
  }

  // Map to file paths
  const source = selectedSets.map((set) => path.join(TEMP_DIR, `${set}.json`));

  // Style Dictionary Configuration
  const config = {
    source: source,
    platforms: {
      json: {
        transformGroup: 'tokens-studio',
        buildPath: `${OUTPUT_DIR}/`,
        files: [
          {
            destination: `${theme.name}.json`,
            format: 'json/flat',
          },
        ],
      },
    },
    // Verbose logging to help debug references
    log: {
      verbosity: 'verbose'
    }
  };

  // Build
  // In v5, we create an instance
  const sd = new StyleDictionary(config);
  await sd.buildAllPlatforms();
}

processTokens();
