import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  DestroyRef,
  viewChild,
  ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormControl,
  Validators
} from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

export interface TodoItem {
  id: number;
  title: string;
  completed: boolean;
}

export type FilterType = 'all' | 'active' | 'completed';

@Component({
  selector: 'app-to-do-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './to-do-list.html',
  styleUrls: ['./to-do-list.scss'],
  // OnPush improves performance by checking the view only on input/signal/event changes
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToDoList implements OnInit {
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);

  editingId = signal<number | null>(null);
  private editInput = viewChild<ElementRef<HTMLInputElement>>('editInput');

  editForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(5)]]
  });

  // --- Signal-based State ---
  todos = signal<TodoItem[]>([
    { id: 1, title: 'Review Angular Signals', completed: true },
    { id: 2, title: 'Test app with NVDA screen reader', completed: false }
  ]);
  filter = signal<FilterType>('all');
  searchQuery = signal<string>('');
  // Live region message for NVDA screen reader announcements
  statusMessage = signal<string>('');

  // --- Reactive Form for adding a task ---
  todoForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(5)]]
  });

  // --- Reactive FormControl for debounced search ---
  searchControl = new FormControl('', { nonNullable: true });

  // --- Computed Signals ---
  filteredTodos = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const currentFilter = this.filter();

    return this.todos().filter(todo => {
      const matchesSearch = todo.title.toLowerCase().includes(query);
      const matchesFilter =
        currentFilter === 'all' ||
        (currentFilter === 'active' && !todo.completed) ||
        (currentFilter === 'completed' && todo.completed);

      return matchesSearch && matchesFilter;
    });
  });

  pendingCount = computed(() =>
    this.todos().filter(todo => !todo.completed).length
  );

  ngOnInit(): void {
    // RxJS: wait 300ms after typing stops before updating searchQuery signal
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(value => {
      this.searchQuery.set(value);
    });
  }

  addTodo(): void {
    if (this.todoForm.invalid) {
      this.todoForm.markAllAsTouched();
      this.statusMessage.set('Please enter at least 2 characters for the task.');
      return;
    }

    const title = this.todoForm.controls.title.value.trim();
    if (!title) return;

    const newTodo: TodoItem = {
      id: this.todos().length + 1,
      title: title,
      completed: false
    };

    this.todos.update((list: TodoItem[]) => [newTodo, ...list]);
    this.todoForm.reset();
    this.statusMessage.set(`Added task: ${title}`);
  }

  toggleTodo(id: number): void {
    // this.todos.update((list: TodoItem[]) =>
    //   list.map((item: TodoItem) => item.id == id ? { ...item, completed: !item.completed } : item
    //   )
    // );
    this.todos.update((list: TodoItem[]) => {
      let itemIndex = list.findIndex((item: TodoItem) => item.id == id);
      if (itemIndex == -1) return list;
      let item = list[itemIndex];
      return list.with(itemIndex, { ...item, completed: !item.completed })
    })
    this.statusMessage.set('Task status updated.');
  }

  deleteTodo(id: number): void {
    const target = this.todos().find((item: TodoItem) => item.id === id);
    // this.todos.update(list => list.filter(item => item.id !== id));
    this.todos.update((list: TodoItem[]) => {
      const index = list.findIndex((item: TodoItem) => item.id === id);
      if (index === -1) return list; // Do nothing if id isn't found
      return list.toSpliced(index, 1);
    });
    if (target) {
      this.statusMessage.set(`Deleted task: ${target.title}`);
    }
  }

  setFilter(nextFilter: FilterType): void {
    this.filter.set(nextFilter);
    this.statusMessage.set(`Showing ${nextFilter} tasks.`);
  }

  startEdit(todo: TodoItem): void {
    this.editingId.set(todo.id);
    this.editForm.controls.title.setValue(todo.title);
    this.statusMessage.set(`Editing task: ${todo.title}`);
    // Wait for the @if block to render the input, then focus it
  setTimeout(() => {
    this.editInput()?.nativeElement.focus();
  });
  }

  saveEdit(id: number): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      this.statusMessage.set('Task title must be at least 5 characters long.');
      return;
    }

    const updatedTitle = this.editForm.controls.title.value.trim();
    if (!updatedTitle) return;

    this.todos.update((list: TodoItem[]) => {
      const index = list.findIndex((item: TodoItem) => item.id === id);
      if (index === -1) return list;
      return list.with(index, { ...list[index], title: updatedTitle });
    });

    this.editingId.set(null);
    this.editForm.reset();
    this.statusMessage.set(`Renamed task to: ${updatedTitle}`);
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.editForm.reset();
    this.statusMessage.set('Rename cancelled.');
  }
}