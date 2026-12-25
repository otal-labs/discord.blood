// Where a long name or path may break: after an underscore, a dot or a slash, and between the words of a CamelCase name.
export const wordParts = (name: string) => name.split(/(?<=[_./])|(?<=[a-z\d])(?=[A-Z])/);
