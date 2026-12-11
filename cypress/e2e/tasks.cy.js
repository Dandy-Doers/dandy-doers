/* global describe, it, beforeEach, cy, Cypress */

function signUp() {
  const username = `cypress-${Date.now()}-${Cypress._.random(100000, 999999)}`;

  cy.get('.login-switch-button').click();
  cy.get('#username').type(username);
  cy.get('#pwd').type('cypress-local-test-password');
  cy.get('.login-submit').click();
  cy.get('#task-name').should('be.visible');
}

function addTask(name) {
  cy.get('#task-name').type(name);
  cy.get('.add-task-button').click();
}

describe('Task management', () => {
  beforeEach(() => {
    cy.visit('/', {
      onBeforeLoad(window) {
        window.localStorage.clear();
      },
    });
  });

  it('lets a new user create a task', () => {
    const taskName = `E2E task ${Date.now()}`;
    cy.intercept('POST', '**/tasks').as('createTask');

    signUp();
    addTask(taskName);

    cy.wait('@createTask').its('response.statusCode').should('eq', 201);
    cy.contains('tr', taskName).should('be.visible');
  });

  it('persists task completion after a page reload', () => {
    const taskName = `E2E completed task ${Date.now()}`;
    cy.intercept('POST', '**/tasks').as('createTask');

    signUp();
    addTask(taskName);
    cy.wait('@createTask').its('response.statusCode').should('eq', 201);

    cy.intercept('PUT', '**/tasks/*/complete').as('completeTask');
    cy.contains('tr', taskName)
      .find('[aria-label="Complete task"]')
      .click();
    cy.wait('@completeTask').its('response.statusCode').should('eq', 200);

    cy.intercept('GET', '**/tasks').as('loadTasks');
    cy.reload();
    cy.wait('@loadTasks').its('response.statusCode').should('eq', 200);
    cy.contains('tr', taskName)
      .find('[aria-label="Complete task"]')
      .should('have.attr', 'aria-pressed', 'true');
  });
});
