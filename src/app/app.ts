import { Component, signal } from '@angular/core';
import { ToDoList } from './to-do-list/to-do-list';

@Component({
  imports: [ToDoList],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('my-todo-app');
}
