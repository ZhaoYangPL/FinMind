const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '../src/app/level_config.json');

console.log(`Validating: ${configPath}`);

try {
  if (!fs.existsSync(configPath)) {
    console.error('Error: level_config.json not found!');
    process.exit(1);
  }

  const rawData = fs.readFileSync(configPath, 'utf8');
  let config;
  try {
    config = JSON.parse(rawData);
  } catch (e) {
    console.error('Error: Invalid JSON format', e);
    process.exit(1);
  }

  let events = [];
  if (Array.isArray(config)) {
    events = config;
  } else if (config.events && Array.isArray(config.events)) {
    events = config.events;
  } else {
    console.error('Error: Root must be an array or object with "events" array');
    process.exit(1);
  }

  let errors = 0;
  events.forEach((event, index) => {
    // Check news_id
    if (!event.news_id) {
      console.error(`Error [Index ${index}]: Missing news_id`);
      errors++;
    }
    // Check headline
    if (!event.headline) {
      console.error(`Error [Index ${index}]: Missing headline`);
      errors++;
    }
    // Check impact_score
    if (typeof event.impact_score !== 'number') {
      console.error(`Error [Index ${index}]: impact_score must be a number`);
      errors++;
    } else if (event.impact_score < -1 || event.impact_score > 1) {
      console.error(`Error [Index ${index}]: impact_score must be between -1 and 1. Value: ${event.impact_score}`);
      errors++;
    }
    // Check event_type
    if (!event.event_type) {
      console.error(`Error [Index ${index}]: Missing event_type`);
      errors++;
    }
  });

  if (errors > 0) {
    console.error(`\nValidation FAILED with ${errors} errors.`);
    process.exit(1);
  } else {
    console.log('\nValidation PASSED.');
  }

} catch (err) {
  console.error('Unexpected error:', err);
  process.exit(1);
}
