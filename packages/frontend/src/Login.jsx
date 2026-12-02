import { useState } from 'react';
import './Login.css';

function Login(props) {
  const [creds, setCreds] = useState({ username: '', pwd: '' });
  const [isSignup, setIsSignup] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setCreds({ ...creds, [name]: value });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const handler = isSignup ? props.handleSignup : props.handleLogin;
    handler(creds);
    setCreds({ username: '', pwd: '' });
  }

  function toggleMode() {
    setIsSignup(!isSignup);
    setCreds({ username: '', pwd: '' });
  }

  return (
    <div className="login-page">
      <div className="login-graphic login-graphic-left" aria-hidden="true" />
      <form className="login-card" onSubmit={handleSubmit}>
        <h1 className="login-title">Dandy Doer</h1>
        <p className="login-tagline"> One small step at a time. </p>

        {props.message && (
          <p className="login-message" role="alert">
            {props.message}
          </p>
        )}

        <label htmlFor="username">Username</label>
        <input
          type="text"
          id="username"
          name="username"
          autoComplete="username"
          value={creds.username}
          onChange={handleChange}
        />
        <label htmlFor="pwd">Password</label>
        <input
          type="password"
          id="pwd"
          name="pwd"
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          value={creds.pwd}
          onChange={handleChange}
        />

        <button type="submit" className="login-submit">
          {isSignup ? 'Sign Up' : 'Log In'}
        </button>

        <p className="login-switch-text">
          {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          <button
            type="button"
            className="login-switch-button"
            onClick={toggleMode}
          >
            {isSignup ? 'Log In' : 'Sign Up'}
          </button>
        </p>
      </form>
      <div className="login-graphic login-graphic-right" aria-hidden="true" />
    </div>
  );
}

export default Login;
