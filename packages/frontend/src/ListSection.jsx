function ListSection({
  lists,
  selectedListId,
  onSelectList,
  setSelectedTaskId,
  moveTaskToList,
}) {
  return (
    <details className="lists-section">
      <summary className="sidebar-section-title">Lists</summary>
      <ul>
        {lists.map((list) => (
          <li
            className="user-list"
            key={list._id}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
            }}
            onDrop={(event) => {
              event.preventDefault();
              event.stopPropagation();

              const taskId = event.dataTransfer.getData('text/plain');

              if (taskId) {
                moveTaskToList(taskId, list._id);
              }
            }}
          >
            <button
              className="user-list-select"
              type="button"
              aria-current={list._id === selectedListId ? 'page' : undefined}
              onClick={() => {
                onSelectList(list._id);
                setSelectedTaskId([]);
              }}
            >
              {list.name}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

export default ListSection;
