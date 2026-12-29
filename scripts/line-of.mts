import ts from "typescript";

/**
 * The line of a field such as research.projects[0].link in a profile file. When the
 * field is not written out there, it is the line of the nearest thing around it.
 */
export function lineOf(source: string, field: string): number {
  const file = ts.createSourceFile("profile.ts", source, ts.ScriptTarget.Latest, true);
  let node: ts.Node = file;
  let value: ts.Expression | undefined;
  ts.forEachChild(file, function find(child): void {
    if (ts.isVariableDeclaration(child) && child.name.getText() === "profile") {
      node = child;
      value = child.initializer;
    } else ts.forEachChild(child, find);
  });
  for (const step of field.match(/[^.[\]]+/g) ?? []) {
    if (value && ts.isObjectLiteralExpression(value)) {
      const property = value.properties.find((item) => item.name?.getText() === step);
      if (!property) break;
      node = property;
      value = ts.isPropertyAssignment(property) ? property.initializer : undefined;
    } else if (value && ts.isArrayLiteralExpression(value) && value.elements[Number(step)]) {
      node = value = value.elements[Number(step)];
    } else break;
  }
  return file.getLineAndCharacterOfPosition(node.getStart()).line + 1;
}
