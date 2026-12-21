import * as t from '@babel/types';
import { NodePath } from '@babel/traverse';

type TransparentExprWrapper = t.TSAsExpression | t.TSInstantiationExpression | t.TSSatisfiesExpression | t.TSTypeAssertion | t.TSNonNullExpression | t.TypeCastExpression | t.ParenthesizedExpression;
declare function isTransparentExprWrapper(node: t.Node): node is TransparentExprWrapper;
declare function skipTransparentExprWrappers(path: NodePath<t.Expression>): NodePath<t.Expression>;
declare function skipTransparentExprWrapperNodes<T extends t.Node>(node: T): T extends t.Expression ? t.Expression : T;
/**
 * Return the outermost transparent expression wrapper around `path`, or
 * `path` itself when it is not wrapped. The parent of the result shows how
 * the expression is used: in `(a.b as any)()`, it is the call of `a.b`.
 */
declare function walkUpTransparentExprWrappers(path: NodePath): NodePath;

export { type TransparentExprWrapper, isTransparentExprWrapper, skipTransparentExprWrapperNodes, skipTransparentExprWrappers, walkUpTransparentExprWrappers };
