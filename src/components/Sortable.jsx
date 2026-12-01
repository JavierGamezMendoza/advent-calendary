// Listas reordenables arrastrando (ratón, táctil y teclado) con @dnd-kit.
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

export function SortableList({ items, onReorder, children }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const ids = items.map((it) => it.id)

  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    onReorder(arrayMove(items, ids.indexOf(active.id), ids.indexOf(over.id)))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  )
}

// `children` es una función que recibe el asa (⠿) para colocarla donde se quiera.
export function SortableItem({ id, className = '', children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id })

  const handle = (
    <button
      type="button"
      className="drag-handle"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label="Arrastrar para cambiar el orden"
      title="Arrastrar para cambiar el orden"
    >
      ⠿
    </button>
  )

  return (
    <div
      ref={setNodeRef}
      className={`${className} ${isDragging ? 'dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition, position: 'relative', zIndex: isDragging ? 20 : undefined }}
    >
      {children(handle)}
    </div>
  )
}
