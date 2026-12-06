const Workflow = require("../models/Workflow");
const WorkflowRun = require("../models/WorkflowRun");
const Task = require("../models/Task");
const Notification = require("../models/Notification");
const User = require("../models/User");

async function runWorkflows({ businessId, trigger, eventKey, customer = null, lead = null, order = null }) {
  const workflows = await Workflow.find({ businessId, trigger, isActive: true }).lean();
  const owner = await User.findOne({ businessId, role: "USER" }).select("_id").lean();
  for (const workflow of workflows) {
    let run;
    try {
      run = await WorkflowRun.create({
        businessId, workflow: workflow._id, eventKey: String(eventKey),
        status: "SUCCEEDED"
      });
    } catch (error) {
      if (error.code === 11000) continue;
      throw error;
    }
    try {
      const dueAt = new Date(Date.now() + (workflow.delayMinutes || 0) * 60000);
      let resultId = null;
      if (workflow.action === "CREATE_FOLLOW_UP" || workflow.action === "CREATE_PROMISE_TASK") {
        const task = await Task.create({
          businessId,
          title: workflow.taskTitle || (workflow.action === "CREATE_PROMISE_TASK" ? "Fulfil customer commitment" : "Follow up with customer"),
          type: workflow.action === "CREATE_PROMISE_TASK" ? "PROMISE" : "FOLLOW_UP",
          dueAt, customer, lead, order, source: "WORKFLOW",
          createdBy: owner?._id || null
        });
        resultId = task._id;
      } else if (workflow.action === "CREATE_NOTIFICATION" && owner) {
        const notification = await Notification.create({
          businessId, user: owner._id, title: workflow.name,
          message: workflow.description || `Workflow triggered: ${trigger}`,
          type: "WORKFLOW", relatedId: order || lead || customer || null
        });
        resultId = notification._id;
      }
      await WorkflowRun.updateOne({ _id: run._id }, { $set: { resultId } });
    } catch (error) {
      await WorkflowRun.updateOne({ _id: run._id }, { $set: { status: "FAILED", error: String(error.message).slice(0,500) } });
    }
  }
}
module.exports = { runWorkflows };
