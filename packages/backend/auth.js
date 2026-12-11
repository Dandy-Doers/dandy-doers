import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { addList } from './list-services.js';
import { addTask } from './task-services.js';
import User from './user.js';

function generateAccessToken(user) {
  return new Promise((resolve, reject) => {
    jwt.sign(
      { userId: user._id.toString(), username: user.username },
      process.env.TOKEN_SECRET,
      { expiresIn: '1d' },
      (error, token) => {
        if (error) {
          reject(error);
        } else {
          resolve(token);
        }
      }
    );
  });
}

export function registerUser(req, res) {
  const { username, pwd } = req.body ?? {};

  if (
    typeof username !== 'string' ||
    typeof pwd !== 'string' ||
    !username ||
    !pwd
  ) {
    return res.status(400).send('Bad request: Invalid input data.');
  }

  User.findOne({ username })
    .then((existingUser) => {
      if (existingUser) {
        return res.status(409).send('Username already taken');
      }
      return bcrypt
        .genSalt(10)
        .then((salt) => bcrypt.hash(pwd, salt))
        .then((hashedPassword) => new User({ username, hashedPassword }).save())
        .then((user) =>
          addList(user._id, { name: 'Welcome to Dandy Doer!' }).then((list) =>
            Promise.all(
              ['Click the circle to complete a task', 
                'Click the pencil icon to add notes, a deadline, or tags',
                 'Archive a task with the box icon, or delete it with the x',
                'Drag a task to reorder it',
              'Try clicking the gear icon for a different color theme',
            "Delete this list with the trash icon when you're ready, or change it to be your own"].map((name, position) =>
                addTask(user._id, { name, listId: list._id, position })
              )
            ).then(() => user)
          )
        )
        .then((user) => generateAccessToken(user))
        .then((token) => res.status(201).send({ token: token }));
    })
    .catch((error) => {
      console.error('Could not register user: ', error);
      res.status(500).send('Could not register user');
    });
}

export function authenticateUser(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('No token received');
    res.status(401).end();
  } else {
    jwt.verify(token, process.env.TOKEN_SECRET, (error, decoded) => {
      if (decoded?.userId) {
        req.userId = decoded.userId;
        next();
      } else {
        console.log('JWT error:', error ?? 'Token has no userId');
        res.status(401).end();
      }
    });
  }
}

export function loginUser(req, res) {
  const { username, pwd } = req.body ?? {};

  if (typeof username !== 'string' || typeof pwd !== 'string') {
    return res.status(401).send('Unauthorized');
  }

  User.findOne({ username })
    .then((user) => {
      if (!user) {
        res.status(401).send('Unauthorized');
        return null;
      }
      return bcrypt.compare(pwd, user.hashedPassword).then((matched) => {
        if (!matched) {
          res.status(401).send('Unauthorized');
          return null;
        }
        return generateAccessToken(user).then((token) =>
          res.status(200).send({ token: token })
        );
      });
    })
    .catch((error) => {
      console.error('Could not log in user: ', error);
      res.status(500).send('Could not log in user');
    });
}
