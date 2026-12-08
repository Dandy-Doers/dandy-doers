import taskModel from './task.js';
import listModel from './list.js';

function getLists(userId) {
  return listModel.find({ userId });
}

function findListById(userId, list) {
  return listModel.findOne({ _id: id, userId });
}

function addList(userId, list) {
  const listToAdd = new listModel({ ...list, userId });
  return listToAdd.save();
}

function updateListName(userId, id, updatedName) {
  return findLListById(userId, id).then((list) => {
    if (!list) return null;
    list.name = updatedName.name;
    return list.save();
  });
}

async function deleteList(userId, id) {
  const list = await findListById(userId, id);
  if (!list) return null;

  // delete all tasks before deleting list to prevent orphaned tasks
  await taskModel.deleteMany({ listId: list._id, userId });
  return listModel.findByIdAndDelete(list._id);
}

export { getLists, findListById, addList, updateListName, deleteList };
