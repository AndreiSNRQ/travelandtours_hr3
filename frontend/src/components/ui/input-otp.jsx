import React, { useEffect } from 'react';

const InputOtp = ({ value = '', onChange, length = 6, onComplete }) => {
  const currentValue = value || '';
  
  const handleChange = (e, index) => {
    let inputValue = e.target.value;
    
    // Get only the last character if multiple chars entered
    if (inputValue.length > 1) {
      inputValue = inputValue.slice(-1);
    }
    
    // Only allow digits
    if (inputValue && !/^\d$/.test(inputValue)) return;
    
    const newValue = currentValue.split('');
    // Ensure array has enough length
    while (newValue.length < length) {
      newValue.push('');
    }
    newValue[index] = inputValue;
    const joined = newValue.join('');
    onChange(joined);
    
    // Auto-advance to next input if digit was entered
    if (inputValue && index < length - 1) {
      setTimeout(() => {
        const nextInput = document.getElementById(`otp-input-${index + 1}`);
        if (nextInput) nextInput.focus();
      }, 0);
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const newValue = currentValue.split('');
      // Ensure array has enough length
      while (newValue.length < length) {
        newValue.push('');
      }
      
      if (newValue[index]) {
        // Clear current input
        newValue[index] = '';
        onChange(newValue.join(''));
      } else if (index > 0) {
        // Move to previous input if current is empty
        const prevInput = document.getElementById(`otp-input-${index - 1}`);
        if (prevInput) {
          // Clear previous input value
          newValue[index - 1] = '';
          onChange(newValue.join(''));
          prevInput.focus();
        }
      }
    }
  };

  const handleFocus = (e) => e.target.select();
  
  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    onChange(pastedData);
    
    // Focus the next empty input or last input
    const nextEmptyIndex = Math.min(pastedData.length, length - 1);
    const targetInput = document.getElementById(`otp-input-${nextEmptyIndex}`);
    if (targetInput) targetInput.focus();
  };
  
  // Auto-submit when complete
  useEffect(() => {
    if (currentValue.length === length && onComplete) {
      onComplete(currentValue);
    }
  }, [currentValue, length, onComplete]);

  return (
    <div style={{ display: 'flex', gap: '8px' }}>
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          id={`otp-input-${i}`}
          type="text"
          inputMode="numeric"
          pattern="\d*"
          maxLength="1"
          value={currentValue[i] || ''}
          onChange={(e) => handleChange(e, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          onFocus={handleFocus}
          onPaste={handlePaste}
          autoComplete="off"
          style={{
            width: '2rem',
            height: '2rem',
            textAlign: 'center',
            fontSize: '1.25rem',
            border: '1px solid #ccc',
            borderRadius: '4px',
          }}
        />
      ))}
    </div>
  );
};

export default InputOtp;