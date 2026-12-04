// Node 테스트 프로세스에서 네이티브 경계 모듈을 대체한다.
import Module from "node:module";

export function mockModule(path: string, exports: unknown) {
  const module = new Module(path);
  module.exports = exports;
  module.loaded = true;
  require.cache[path] = module;
}
