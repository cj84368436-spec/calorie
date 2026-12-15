import {test} from "node:test";
import assert from "node:assert/strict";
import {record} from "../qaMetrics";
test("QA 재방문은 첫 실행의 다음 날과 7일 뒤에만 표시한다",()=>{
  const first=record({},"open",100);
  const next=record(record(first,"success",100),"open",101);
  assert.deepEqual(record(record(next,"success",103),"open",107),
    {open:100,success:100,d1:101,d7:107});
  assert.deepEqual(record(first,"open",108),first);
});
