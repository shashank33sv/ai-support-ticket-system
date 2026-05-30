import { useState, useRef, useCallback } from 'react';
import { createTicket, classifyTicket } from '../api';
import './TicketForm.css';

const CATEGORIES = ['billing', 'technical', 'account', 'general'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];

const EMPTY = { title: '', description: '', category: '', priority: '' };

export default function TicketForm({ onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [classifying, setClassifying] = useState(false);
  const [suggestion, setSuggestion] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const debounceRef = useRef(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const runClassify = useCallback(async (description) => {
    if (description.trim().length < 20) return;
    setClassifying(true);
    setSuggestion(null);
    try {
      const result = await classifyTicket(description);
      setSuggestion(result);
      setForm(prev => ({
        ...prev,
        category: prev.category || result.suggested_category,
        priority: prev.priority || result.suggested_priority,
      }));
      setErrors(prev => ({ ...prev, category: '', priority: '' }));
    } catch {
      // graceful — just no suggestion
    } finally {
      setClassifying(false);
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));

    if (name === 'description') {
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => runClassify(value), 800);
    }
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (form.title.length > 200) errs.title = 'Max 200 characters';
    if (!form.description.trim()) errs.description = 'Description is required';
    if (!form.category) errs.category = 'Category is required';
    if (!form.priority) errs.priority = 'Priority is required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      await createTicket(form);
      setForm(EMPTY);
      setSuggestion(null);
      showToast('Ticket submitted successfully!');
      onCreated && onCreated();
    } catch (err) {
      showToast(err.message || 'Failed to submit ticket', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="form-page">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}

      <div className="form-card">
        <div className="form-header">
          <h2>Create Support Ticket</h2>
          <p>Provide details about your issue below</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label>Title <span className="req">*</span></label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="What seems to be the problem?"
              maxLength={200}
              className={errors.title ? 'error' : ''}
            />
            <div className="field-footer">
              {errors.title && <span className="err-msg">{errors.title}</span>}
              <span className="char-count">{form.title.length}/200</span>
            </div>
          </div>

          <div className="field">
            <label>Description <span className="req">*</span></label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Please provide as much detail as possible. Our AI will automatically suggest a category and priority based on your input."
              rows={6}
              className={errors.description ? 'error' : ''}
            />
            <div className="field-footer">
              {errors.description && <span className="err-msg">{errors.description}</span>}
            </div>

            {classifying && (
              <div className="ai-status">
                <span className="spinner" /> 
                Analyzing your issue with AI...
              </div>
            )}
            
            {suggestion && !classifying && (
              <div className="ai-badge">
                <span style={{ fontSize: '18px' }}>✨</span>
                <span>
                  AI Suggestion: <strong>{suggestion.suggested_category}</strong> category with <strong>{suggestion.suggested_priority}</strong> priority.
                </span>
              </div>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label>
                Category <span className="req">*</span>
                {suggestion && <span className="ai-tag">AI Suggested</span>}
              </label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className={errors.category ? 'error' : ''}
              >
                <option value="">Choose category</option>
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
              {errors.category && <span className="err-msg">{errors.category}</span>}
            </div>

            <div className="field">
              <label>
                Priority <span className="req">*</span>
                {suggestion && <span className="ai-tag">AI Suggested</span>}
              </label>
              <select
                name="priority"
                value={form.priority}
                onChange={handleChange}
                className={errors.priority ? 'error' : ''}
              >
                <option value="">Choose priority</option>
                {PRIORITIES.map(p => (
                  <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                ))}
              </select>
              {errors.priority && <span className="err-msg">{errors.priority}</span>}
            </div>
          </div>

          <button type="submit" className="submit-btn" disabled={submitting || classifying}>
            {submitting ? <><span className="spinner" /> Creating Ticket...</> : '⚡ Create Support Ticket'}
          </button>
        </form>
      </div>
    </div>
  );
}
