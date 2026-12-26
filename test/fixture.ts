export const DIFF = `diff --git a/src/price.ts b/src/price.ts
index 111..222 100644
--- a/src/price.ts
+++ b/src/price.ts
@@ -1,4 +1,5 @@
 import { round } from './round';
 export function price(total: number) {
--- old note
-  return total;
+  const fee = 2;
+  return round(total + fee);
 }
@@ -10 +11,2 @@ export const x = 1;
-const a = 1;
+const a = 2;
+const b = 3;
\\ No newline at end of file
diff --git a/src/price.spec.ts b/src/price.spec.ts
new file mode 100644
--- /dev/null
+++ b/src/price.spec.ts
@@ -0,0 +1 @@
+test('price', () => {});
diff --git a/old.ts b/new.ts
similarity index 100%
rename from old.ts
rename to new.ts
`;
