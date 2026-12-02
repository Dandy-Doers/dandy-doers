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
          <li className="user-list" key={list._id}>
            <button
              className="user-list-select"
              type="button"
              aria-current={list._id === selectedListId ? 'page' : undefined}
              onClick={() => {
                onSelectList(list._id);
                setSelectedTaskId([]);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
              }}
              onDrop={(event) => {
                event.preventDefault();
                event.stopPropagation();

                const taskId = event.dataTransfer.getData('text/plain');

                console.log('SIDEBAR DROP');
                console.log('Task ID:', taskId);
                console.log('Destination list ID:', list._id);

                if (taskId) {
                  moveTaskToList(taskId, list._id);
                }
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
