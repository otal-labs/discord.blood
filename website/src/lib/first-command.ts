// The first command of the README's bot, taken apart: the home page shows the code beside what a user sees of it.
export interface FirstCommand {
	code: string;
	name: string;
	description: string;
	option: string;
	optionDescription: string;
	min: string;
	standard: string;
}

export function firstCommand(program: string): FirstCommand {
	const found = /@derive\(discord\.Commands\)\nenum \w+ \{\n( {4}\/\/\/ (.+)\n {4}(\w+) \{\n {8}\/\/\/ (.+)\n {8}@discord\.Commands\(min: (\d+)\) (\w+): \w+ = (\d+),\n {4}\},\n)/.exec(program);
	if (!found) throw new Error("The README's bot no longer starts with a command of one number with a minimum and a default, which the home page shows");
	const [head, , description, variant, optionDescription, min, option, standard] = found;
	return { code: `${head}}`, name: variant.replace(/(?<=.)([A-Z])/g, '_$1').toLowerCase(), description, option, optionDescription, min, standard };
}
