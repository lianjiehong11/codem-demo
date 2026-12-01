import assert from "node:assert";
import { parseApprovalCallback, ApprovalClient, ApprovalError } from "../src/approval/index.ts";

// 1. 合法回调
const record = parseApprovalCallback({
  event_type: "approval",
  instance_id: "inst_1",
  task_id: "task_1",
  action: "APPROVE",
  operator_id: "ou_123",
  comment: "ok",
  operate_at: 1796095300,
});
assert.strictEqual(record?.action, "approved");
assert.strictEqual(record?.taskId, "task_1");
assert.ok(record && record.operatedAt.endsWith("Z"));

// 2. 非审批事件 / 缺字段
assert.strictEqual(parseApprovalCallback({ event_type: "other" }), null);
assert.strictEqual(parseApprovalCallback({ event_type: "approval" }), null);

// 3. 拒绝动作
const rejected = parseApprovalCallback({
  event_type: "approval",
  instance_id: "i",
  task_id: "t",
  action: "REJECT",
});
assert.strictEqual(rejected?.action, "rejected");

// 4. 客户端缺凭据
assert.throws(() => new ApprovalClient({ appId: "", appSecret: "" }), /required/);

// 5. token 缓存 + 拉取任务（mock fetch）
let tokenCalls = 0;
const fakeFetch = (async (url) => {
  if (String(url).includes("tenant_access_token")) {
    tokenCalls += 1;
    return new Response(JSON.stringify({ code: 0, tenant_access_token: "t", expire: 7200 }), { status: 200 });
  }
  return new Response(
    JSON.stringify({ code: 0, data: { task_list: [{ id: "task_9", name: "请假审批", user_id: "u1", create_time: 1796095300 }] } }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
});
const client = new ApprovalClient({ appId: "a", appSecret: "s", fetchImpl: fakeFetch });
const tasks = await client.listInstanceTasks("apc", "inst");
assert.strictEqual(tasks.length, 1);
assert.strictEqual(tasks[0].id, "task_9");
assert.strictEqual(tasks[0].title, "请假审批");
await client.listInstanceTasks("apc", "inst");
assert.strictEqual(tokenCalls, 1, "token should be cached");

// 6. 业务错误码
const errFetch = async () =>
  new Response(JSON.stringify({ code: 230002, msg: "approval not found" }), { status: 200 });
const errClient = new ApprovalClient({ appId: "a", appSecret: "s", fetchImpl: errFetch });
await assert.rejects(
  () => errClient.listInstanceTasks("x", "y"),
  (e) => e instanceof ApprovalError && e.code === "230002",
);

console.log("approval plugin self-test: all 6 checks passed");
