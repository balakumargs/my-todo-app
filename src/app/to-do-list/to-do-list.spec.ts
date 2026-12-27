import {
  ComponentFixture,
  TestBed,
  fakeAsync,
  tick
} from '@angular/core/testing';
import { ToDoList } from './to-do-list';

describe('ToDoList', () => {
  let component: ToDoList;
  let fixture: ComponentFixture<ToDoList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToDoList] // Standalone component is imported directly
    }).compileComponents();

    fixture = TestBed.createComponent(ToDoList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should add a valid todo item', () => {
    const initialCount = component.todos().length;

    component.todoForm.controls.title.setValue('Write unit tests');
    component.addTodo();
    fixture.detectChanges();

    expect(component.todos().length).toBe(initialCount + 1);
    expect(component.todos()[0].title).toBe('Write unit tests');
    expect(component.statusMessage()).toContain('Added task');
  });

  it('should not add an invalid (too short) todo item', () => {
    const initialCount = component.todos().length;

    component.todoForm.controls.title.setValue('A');
    component.addTodo();

    expect(component.todos().length).toBe(initialCount);
    expect(component.todoForm.controls.title.invalid).toBeTrue();
  });

  it('should toggle a todo completion status', () => {
    const target = component.todos()[0];
    const previousState = target.completed;

    component.toggleTodo(target.id);

    expect(component.todos()[0].completed).toBe(!previousState);
  });

  it('should delete a todo item', () => {
    const targetId = component.todos()[0].id;
    const initialCount = component.todos().length;

    component.deleteTodo(targetId);

    expect(component.todos().length).toBe(initialCount - 1);
  });

  it('should filter completed and active tasks', () => {
    component.setFilter('completed');
    expect(component.filteredTodos().every(t => t.completed)).toBeTrue();

    component.setFilter('active');
    expect(component.filteredTodos().every(t => !t.completed)).toBeTrue();
  });

  it('should debounce search input by 300ms', fakeAsync(() => {
    component.searchControl.setValue('NVDA');
    expect(component.searchQuery()).toBe('');

    tick(300);
    expect(component.searchQuery()).toBe('NVDA');
  }));

  it('should render the heading in the HTML template', () => {
    let compiled = fixture.nativeElement.querySelector('h1') as HTMLElement;
    expect(compiled.textContent).toContain('To-Do');
    expect(compiled.textContent).toBe('To-Do List');
  })
});