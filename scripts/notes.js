'use strict';
// The sentence added under the header of each skill that needs tools (see skills/graut/needs.json),
// so that a skill called directly checks them the same way Graut does.
const toolNote = (name) =>
  `> Graut: before using this skill, run \`node "<skill-dir>/../graut/scripts/graut.js" tools ${name}\`, where \`<skill-dir>\` is this folder. If something is missing, run the same command with \`--install\` after the user agrees, or straight away when they run this session in auto mode; otherwise ask first.`;
const withNote = (text, name) => text.replace(/^(---\r?\n[\s\S]*?\r?\n---\r?\n)/, (head) => `${head}\n${toolNote(name)}\n`);
module.exports = { toolNote, withNote };
