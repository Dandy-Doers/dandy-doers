# Technical Specifications

## Updates from Previous Verison

- Add data schema/model describing data involved in Dandy Doers application.
- Add updated UML sequence, use case, and class diagrams accompained by brief explainations for each.
- Include additional context/background about Dandy Doers.
- Add list of non-goals/out of scope functionality.
- Include user stories as product requirements and update technical (non-functional) requirements.
- Add unique user data ownership - each user's lists, tasks, and other settings are private and no longer universal.

## Front Matter

- Title:
- Authors: Hannah Bratten, Annalise Buonya, Laura Zhu, Meher Virk
- Team: Dandy Doers
- Created on: October 23rd, 2026
- Last updated: December 9th, 2026
- Project Repository (Link to your GH repo): [Dandy Doers Project Repository](https://github.com/Dandy-Doers/dandy-doers)

## Product Vision and Scope

### Overview

Dandy Doers is a web-based to-do list application. This document describes its current features, technical requirements, development setup, and known risks. The application uses React and Vite for the frontend, Node.js and Express for the backend, and MongoDB to store tasks and lists.

### Summary of Existing Functionality

Users can create, rename, and delete to-do lists, and create, edit, and reorder their tasks. Tasks can be archived, restored, moved to a deleted section, or permanently deleted. Users can search for tasks by name. The frontend uses HTTP requests to access task and list data stored in MongoDB. Users can pick their own color themes, set alerts for tasks, and use a study timer. Each user has their own account, and every list and task belongs to the user who created it, so users only see their own data.

### Context and Background

Dandy Doers, the to-do list app, was developed to address several potential problems with current task-organization apps like Notion and Apple Notes, as well as physical organizational methods such as sticky notes and calendar books. However, choosing one method can mean giving up a benefit the user values in another. As an example, a user might prefer a sticky note because it stays visible on their desk, but lose access to that reminder when they leave home. In hand, another user may enjoy a checklist for easily adding and checking off tasks, but also have task deadlines in their calendar to know about upcoming tasks. If they record a task in both places and its deadline changes, they have to remember to update both copies. Separating user preferences across modalities can make the overall experience less streamlined and manageable, and more disorganized and time-intensive to maintain tasks. In either case, the user has a method they like, but the problem arises when they need a benefit that their preferred method doesn’t provide.

These trade-offs shaped our team’s goals of customizability and convenience. We chose a web application so users could refer back to their tasks wherever they have browser access. Our goal is to let users keep a task in one place even when they want to organize or view it in different ways (i.e., upcoming dashboard or list view).

## User Personas
1. User Persona: Jasmine, Materials Engineering student

Jasmine is a 21 year old student who is taking a full 20 credit course load while also working on a research project and participating in a club. In her free time she loves playing soccer and video games. She spends most of her days going between her classes, office hours, and research lab so she rarely has the time to sit down and properly organize her week. Since she already has such a hectic schedule, she doesn’t have the time or patience to learn a software that is super complex and takes time to start using. So she wants something she can easily open in a browser between classes, add or delete a task easily, and trust that everything will be there later. Her largest sources of annoyance are forgetting important deadlines and leaving her planner on her desk back home when she needs it the most. She wants one clear thing that shows her what’s due soon, lets her make different lists for different classes and commitments, and works on a browser so she doesn't have to carry extra weight like paper planners around.   

2. User Persona: Mia Williams, Computer Science Professor

Mia is a 42 year old computer science professor and researcher who is also a mother to a ten year old and an eight year old. On Mondays, Wednesdays, and Fridays, she teaches three different computer science classes from 8am to 2pm, and on Tuesdays, Thursdays, and Saturdays, she works on AI research and manages grad students in her lab from 9am to 1pm. From 3am to 7pm on weekdays, she picks her kids up from school and takes them to sports practices, and she sometimes makes dinner when her husband's work runs late. With all of these responsibilities, it is difficult for her to keep track of everything at once, especially since her schedule requires changes and flexibility. Her largest source of annoyance is missing things because she has too much going on and forgets. She wants one platform that holds all of her tasks, lets her make different lists for school, research, and family, and helps her stay on top of every responsibility.

## Stories/Requirement Details

### Product Requirements

1. As a busy college student, I want to categorize my tasks by importance level so I can determine which tasks to do first.
2. As a human who makes mistakes, I want to delete tasks so that if I don’t actually need to do something, I can remove it and keep my list reflecting the work I still have to do.
3. As a human who makes mistakes, I want to edit tasks in place so that if I make a typo or small mistake, I can fix it without deleting the entire task.
4. As a person without a photographic memory, I want a login page with an email and password, with tasks saved in my user account, so I can save my list and access it more than once.
5. As a college student who loves organizing with color, I want to color-coordinate tasks on my to-do list so I can clearly see which task belongs to which class.
6. As a procrastinator, I want my tasks to disappear from the list when I complete them so I feel satisfied by being productive.
7. As a person who loves hierarchy, I want to be able to bold and underline key words so that I can keep my tasks/notes easy to read visually.
   As a student who likes visual design, I want to change the background theme so I can bring joy to small parts of my life.
8. As a college student who likes keeping everything in one place, I want to add an optional description to my tasks so I can leave notes for myself per task.
9. As a college student who values keeping tasks organized, I want to add labels to my tasks so I know which tasks fall under the same category.
10. As a college student who wants to finish tasks on time, I want to set dates and times for my to-do list tasks so I can stay organized and complete them systematically.
11. As a college student who likes smooth transitions in my applications, I want my to-do list to have visually appealing transitions when adding or deleting tasks so I feel more motivated and satisfied when using the list.
12. As a forgetful college student, I want a dashboard with my upcoming tasks on my To-Do list so I can keep track of my deadlines.
13. As a forgetful college student, I want to archive previously completed tasks so I can reference them later, refer back to work I’ve already finished, and minimize repeating tasks.
14. As a college student who forgets to save their work, I want in-progress To-Do tasks to save their current state when I leave the application so I can finish the task later.

### Functional Requirements

1. The application shall allow users to create, view, rename, and delete to-do lists.
2. The application shall allow users to create tasks in a list, edit task names and notes, and permanently delete tasks.
3. The application shall allow users to reorder tasks within a list and retain that order.
4. The application shall allow users to archive tasks and restore archived tasks.
5. The application shall provide a deleted-tasks section where users can restore tasks or permanently delete them.
6. The application shall allow users to search for tasks by name.
7. The application shall allow users to change their color theme.
8. The application shall allow users to customize their deadline notification preferences and recurrences and preserve those changes.
9. The application shall allow users to customize their normal and pomodoro timer preferences and preserve those changes.
10. The application shall allow users to drag and drop tasks to another valid list.
11. Deleting a list shall also delete its associated tasks so that no orphaned tasks remain.
12. The application shall show each signed-in user only their own lists and tasks.
13. The application shall store theme, alert, and upcoming preferences separately for each user, so switching accounts does not apply another user's settings.

### Technical Requirements

1. The backend shall persist task and list data in MongoDB.
2. The backend shall validate required task and list names and reject task creation when its referenced list is invalid or does not exist.
3. The backend shall avoid exposing raw database errors to users.
4. The application shall ensure that every saved task and list has a valid, non-blank name.
5. The application shall preserve the saved order of tasks within each list after the backend restarts.
6. The application shall delete its associated tasks and preserve tasks belonging to other lists when a list is deleted.
7. The application shall only allow the signed-in owner to view or modify their lists and tasks.

## Non-Goals / Out of Scope

These are functionalities that we chose to exclude from our project deliverable.

- Sharing a to-do-list with other active users within the application.
- Exporting a task or list to an external application or to a file format such as PDF or JPEG.
- Creating a user-custom color theme.
- Importing user-custom sounds for notification and timer settings.
- Changing an account’s username and password within the application.
- Automatically syncing task deadlines with external calendars such as Google Calendar or Apple Calendar.
- Reorder tasks using only keyboard inputs.

## Future Goals

- Text to speech (accessibility)
- Create subtasks under tasks
- Task sorting
- Additional aesthetic things (fonts, text color, bold/italics, etc)

## Design

### Tech Stack

**Frontend:** React, Vite\
**Backend:** Node.js, Express\
**Database:** MongoDB\
**Login:** JWT, bcrypt\
**Testing:** Jest, Mockingoose, Cypress\
**Formatting:** Prettier, ESLint\
**Deployment:** Vercel\
**Codebase:** Github

### Design Diagrams

<ins>**Class Diagram**</ins> can be accessed here: [Dandy Doer UML Class Diagram](https://www.figma.com/board/eHvUhWoignv45YRMORW6HN/Dandy-Doers-UML-Class-Diagram?node-id=0-1&t=M86uwhZvnIu6f2yr-1)

The UML class diagram shows website organizes tasks through three entities: User, TodoList, and Task. Each user has a name and an ID and can create or delete lists. A user may own zero or more lists, and each list belongs to exactly one user. Each list has a name and an ID and can add and delete tasks. A list may contain zero or more tasks, and each task belongs to exactly one list. A task stores its ID, title, description, and tags. It can creation time and deadline as DateTime and track whether it is archived or deleted using booleans. A Dandy Doer User can also update a task’s title and description and add/or remove tags!

<ins>**Sequence Diagram**</ins> can be accessed here: [Dandy Doer UML Sequence Diagram](https://www.figma.com/board/JUavm69zMKkjtGnERbB5jB/Dandy-Doers-UML-Sequence-Diagram?node-id=0-1&t=fQRforVZS9eb27H2-1)

The UML sequence diagram illustrates when a Dandy Doer, the User, enters a name for a new task list and clicks Create, the form calls createList(event) in MyApp.jsx. If the name is valid, authFetch() sends it to the backend in a POST /lists request with the user’s authorization header. The backend authenticates the request, validates the name, and calls addList({ name }) in list-services. The list service creates a Mongoose List document and calls save() to store it in MongoDB. Once the save succeeds, the backend returns 201 Created with the saved list and its ID. MyApp reads response, adds the list, and calls setSelectedListId(createdList._id) to select it. MyApp then clears the name field and closes the form.

<ins>**Use Case Diagram**</ins> can be accessed here: [Dandy Doer UML Use Case Diagram](https://www.figma.com/board/nh1miki3Poj4qsUVjog435/Dandy-Doers-UML-Use-Case-Diagram?node-id=0-1&t=aauoEprkhvbzWr3G-1)

The Dandy Doer use case diagram illustrates the Dandy Doer User and the Clock interacting with the to-do list website. The User can register or delete an account, log in or out, and customize the website’s appearance and settings. To organize their work, the User can create, rename, and delete task lists, plus create, edit, complete, search for, and move tasks between lists. The User may also archive or delete tasks. When viewing tasks, the User can choose to view archived or deleted items and restore a task from either group, represented by the extend arrows (an optional action). The User can also run a Pomodoro timer for a focus session. When a task’s deadline arrives, the Clock triggers the Send Deadline Reminder use case, and the User receives the reminder.

### UI Prototype

File link for the screens:
https://www.figma.com/design/sJvD8S5OIWyvyQqi0y9SR8/To-Do-List?node-id=0-1&t=6v3sz0JLnm6T0MK1-1

Prototype link:
https://www.figma.com/proto/sJvD8S5OIWyvyQqi0y9SR8/To-Do-List?node-id=0-1&t=6v3sz0JLnm6T0MK1-1

### Data Schema / Model

Dandy Doer stores user accounts, task lists, and tasks in MongoDB. Each account has a unique username and a password hash. Every task list and task also stores the ID of the user who owns it, and the backend only returns or changes data that belongs to the signed-in user. Each task belongs to a list and stores its content (i.e name), position, schedule(i.e deadline), and status (archived, deleted).

Entity sets:

- User
  - _id
  - username
  - hashedPassword

- Task List
  - _id
  - name
  - userId

- Task
  - _id
  - name
  - listId
  - userId
  - notes
  - tags
  - position
  - deadline
  - repeat
  - archived
  - deleted
  - createdAt
  - updatedAt

Relationship sets:

- Task list contains Task
  - One-to-many relationship. A list can contain zero or more tasks, and each task belongs to exactly one list
- User owns Task list and Task
  - One-to-many relationship. A user can own zero or more lists and tasks, and each list and task has one owner.

## Scope and Prerequisites

This specification covers the task and list features in the current application including user accounts, authentication, and per-user data ownership. It does not define requirements for sharing lists or tasks between users.

### Local Development Prerequisites:

- Install Node.js and npm, then run `npm install` from the repository root.
- Provide access to MongoDB and set `MONGODB_URI` in the backend environment.
- Run both the frontend and backend development servers to use the full application locally.

## Risks and Mitigations

**Risk:** User may get internal database information that should not be made available to the user via error messages.\
**Mitigation:** Backend error handlers return user-facing messages and log technical errors.

**Risk:** Deleting a To-Do List deletes only the list and not the tasks, orphaning tasks in the database.\
**Mitigation:** The backend deletes a list's tasks before deleting the list.

**Risk:** A backend or database outage can prevent users from retrieving or saving their tasks.\
**Mitigation:** The backend returns an error response when an operation fails. The team plans to add database backups and a recovery process; neither is configured in the project yet.

**Risk:** A user may accidentally move a task to the deleted section or permanently delete it.\
**Mitigation:** The application separates moving a task to the deleted section from permanently deleting it. Tasks in the deleted section can be restored.

**Risk:** If saving a reordered task list fails, the displayed order may not match the order stored in the database.\
**Mitigation:** The frontend logs the failed request but does not revert the displayed order.

**Risk:** Blank task or list names may result in failed requests.\
**Mitigation:** The backend rejects blank names when creating tasks and lists. The interface also checks list names before creating or renaming lists.

## Deliberation

### Discussion and Open Questions
- In what ways can our project be improved from what we have now?
- How can we best implement accessibility features to make our product available to all?
- Has research been done on what helps students be productive? If so, is there a way we can project it into our product? 
- What aesthetic changes can we make to our product to make it more appealing to our audience? 
- Would adding more expansive features (like the pomodoro timer) make our product more or less appealing to our audience? 
- How can we improve authentication and security measures of our project? 

## Appendices

### Coverage

Frontend tests use Vitest, and backend tests use Jest. Generate coverage reports from the repository root:

```sh
npm run test:coverage-frontend
npm run test:coverage-backend
```

As of 11/04/2026, our frontend coverage is 99.11% and our backend coverage is 100%.

### Development Workflow

1. Use a feature branch for feature work. Make small fixes on the main branch when appropriate.
2. Keep the branch up to date with the main branch.
3. Add or update tests for the change.
4. Before submitting changes, run these checks from the repository root:

   ```sh
   npm test
   npm run lint
   npm run format
   ```

   To generate coverage reports, run `npm run test:coverage-frontend` and/or `npm run test:coverage-backend`.

5. Commit with a clear message and push the branch.
6. Submit feature branches as pull requests. Before merging, confirm CI checks pass and get a review from at least one other developer.
7. Address issues caused by the change after it is merged.

### Disaster Recovery

What if we get swept up in a tornado and all of our data centers are flying in the sky, burning up, and the schoolbus nearby also gets picked up in the wind of the tornado and smashes into our burning servers?

The team plans to add MongoDB backups and a recovery process. Neither is configured in the project yet. If the database becomes unavailable, it must be restored before the application can resume normal operation.
