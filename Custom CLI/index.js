const { readFile } = require("node:fs/promises");
const { Command } = require("commander");

const program = new Command();

program
  .name("word-count")
  .description("Count the words in a text file")
  .argument("<file>", "path to the file to count")
  .action(async (file) => {
    try {
      const contents = await readFile(file, "utf8");
      const words = contents.trim().split(/\s+/).filter(Boolean);
      const count = words.length;

      console.log(`You have ${count} ${count === 1 ? "word" : "words"} in this file`);
    } catch (error) {
      console.error(`Unable to read "${file}": ${error.message}`);
      process.exitCode = 1;
    }
  });

program.parseAsync(process.argv);
