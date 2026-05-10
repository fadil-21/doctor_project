import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import './Home.css';

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);
  
  const handleHeartClick = (e) => {
    e.preventDefault();
    setLiked(true);
    setTimeout(() => setLiked(false), 800);
  };

  const roleHome = {
    patient: '/dashboard',
    doctor: '/doctor',
    admin: '/admin',
  };

  const handleAction = () => {
    if (user) {
      navigate(roleHome[user.role] || '/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="home-page">
      <nav className="home-nav">
        <div className="home-nav-inner">
          <Link to="/" className="apple-brand">
            <span className={`brand-icon-wrapper ${liked ? 'heart-pop' : ''}`} onClick={handleHeartClick}>
              <Icon name="heart" size={18} className="heart-icon" />
            </span>
            <span className="brand-text-hover">MediBook</span>
          </Link>
          <div className="home-nav-links">
            <a href="#services">Services</a>
            <a href="#how-it-works">How it works</a>
            <a href="#why-us">Why us</a>
            <button className="home-nav-btn" onClick={handleAction}>
              {user ? 'Go to Dashboard' : 'Login'}
            </button>
          </div>
        </div>
      </nav>

      <main>
        <section className="hero">
          <div className="hero-content">
            <p className="hero-kicker">MediBook Care Platform</p>
            <h1>Book care with confidence.</h1>
            <p className="hero-subtitle">
              A premium appointment experience for patients, doctors, and clinics.
              Find trusted specialists, reserve visits, and manage every booking from one polished dashboard.
            </p>
            <div className="hero-actions">
              <button className="btn btn-primary btn-lg" onClick={handleAction}>
                {user ? 'Open Dashboard' : 'Book Appointment'}
              </button>
              {!user && <Link to="/register" className="btn btn-secondary btn-lg">Create Account</Link>}
            </div>
            <div className="hero-highlights">
              <span>Same-day bookings</span>
              <span>Verified doctors</span>
              <span>Private and secure</span>
            </div>
          </div>
          <div className="hero-visual" aria-label="MediBook appointment preview">
            <img src="/portal-hero.png" alt="" />
            <div className="hero-visual-card hero-visual-card-top">
              <span className="status-dot"></span>
              <div>
                <strong>Cardiology visit confirmed</strong>
                <span>Today, 10:30 AM</span>
              </div>
            </div>
            <div className="hero-visual-card hero-visual-card-bottom">
              <div className="mini-avatar">P</div>
              <div>
                <strong>Priya Sharma</strong>
                <span>Verified specialist</span>
              </div>
            </div>
          </div>
        </section>

        <section className="metrics-strip" aria-label="MediBook platform metrics">
          <div>
            <strong>250+</strong>
            <span>Qualified specialists</span>
          </div>
          <div>
            <strong>18k+</strong>
            <span>Appointments completed</span>
          </div>
          <div>
            <strong>4.9 / 5</strong>
            <span>Patient satisfaction</span>
          </div>
        </section>

        <section id="services" className="section">
          <div className="section-heading">
            <h2>Everything you need for modern appointments</h2>
            <p>Designed for patients, doctors, and administrators to stay connected.</p>
          </div>
          <div className="services-grid">
            <article className="card service-card">
              <h3>Discover Specialists</h3>
              <p>Find doctors by specialty and view complete profile details before booking.</p>
            </article>
            <article className="card service-card">
              <h3>Easy Scheduling</h3>
              <p>Choose available slots and confirm appointments quickly without phone calls.</p>
            </article>
            <article className="card service-card">
              <h3>Appointment Tracking</h3>
              <p>Review upcoming and past bookings, including status updates from doctors.</p>
            </article>
          </div>
        </section>

        <section id="how-it-works" className="section section-alt">
          <div className="section-heading">
            <h2>How MediBook works</h2>
          </div>
          <div className="steps-grid">
            <article className="step-card">
              <span>01</span>
              <h3>Create your account</h3>
              <p>Sign up once and keep your details ready for every appointment.</p>
            </article>
            <article className="step-card">
              <span>02</span>
              <h3>Select your doctor</h3>
              <p>Compare profiles, specialties, and availability to choose the best fit.</p>
            </article>
            <article className="step-card">
              <span>03</span>
              <h3>Book and manage visits</h3>
              <p>Confirm your slot and manage changes from your personal dashboard.</p>
            </article>
          </div>
        </section>

        <section id="why-us" className="section">
          <div className="section-heading">
            <h2>Why patients trust us</h2>
          </div>
          <div className="trust-grid">
            <article className="trust-item card">
              <h3>Reliable Platform</h3>
              <p>Fast booking flow and dependable dashboard performance across devices.</p>
            </article>
            <article className="trust-item card">
              <h3>Professional Standards</h3>
              <p>Doctor profiles are structured for clarity and informed patient decisions.</p>
            </article>
            <article className="trust-item card">
              <h3>Secure Access</h3>
              <p>Role-based access keeps patient, doctor, and admin workflows protected.</p>
            </article>
          </div>
        </section>

        <section className="final-cta">
          <h2>Ready to schedule your next appointment?</h2>
          <p>Start in seconds and take control of your healthcare journey.</p>
          <button className="btn btn-primary btn-lg" onClick={handleAction}>
            {user ? 'Continue to Dashboard' : 'Get Started Now'}
          </button>
        </section>
      </main>

      <footer className="home-footer">
        <p>Copyright {new Date().getFullYear()} MediBook. All rights reserved.</p>
      </footer>
    </div>
  );
}
