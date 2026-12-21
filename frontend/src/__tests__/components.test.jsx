import { fireEvent, render, screen } from '@testing-library/react';
import Badge from '../components/Badge.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import Modal from '../components/Modal.jsx';
import Pagination from '../components/Pagination.jsx';
import Toast from '../components/Toast.jsx';
import { showToast } from '../utils/toast.js';

describe('shared UI components', () => {
  test('Badge combines base and custom classes', () => {
    const { container, rerender } = render(<Badge className="sev-High">High</Badge>);
    expect(container.firstChild).toHaveTextContent('High');
    expect(container.firstChild).toHaveClass('badge', 'sev-High');

    rerender(<Badge>Plain</Badge>);
    expect(container.firstChild.className).toBe('badge');
  });

  test('LoadingSpinner renders a loading message', () => {
    render(<LoadingSpinner />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  test('Modal renders only when open and closes on backdrop click only', () => {
    const onClose = jest.fn();
    const { container, rerender } = render(
      <Modal isOpen={false} onClose={onClose}><div>Modal Content</div></Modal>
    );
    expect(container).toBeEmptyDOMElement();

    rerender(<Modal isOpen onClose={onClose}><div>Modal Content</div></Modal>);
    expect(screen.getByText('Modal Content')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Modal Content'));
    expect(onClose).not.toHaveBeenCalled();

    const backdrop = container.querySelector('.modal-backdrop');
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('Pagination displays page state and calls handlers', () => {
    const onPrev = jest.fn();
    const onNext = jest.fn();
    const { rerender } = render(
      <Pagination page={2} total={3} onPrev={onPrev} onNext={onNext} />
    );

    expect(screen.getByText('Page 2/3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Prev' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPrev).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);

    rerender(<Pagination page={1} total={1} onPrev={onPrev} onNext={onNext} />);
    expect(screen.getByRole('button', { name: 'Prev' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  test('Toast component renders nothing', () => {
    const { container } = render(<Toast />);
    expect(container).toBeEmptyDOMElement();
  });

  test('showToast creates a toast element and removes it after three seconds', () => {
    jest.useFakeTimers();
    try {
      showToast('Saved', 'success');
      const toast = document.querySelector('.toast.success');
      expect(toast).not.toBeNull();
      expect(toast).toHaveTextContent('Saved');
      expect(document.getElementById('toastWrap')).not.toBeNull();

      jest.advanceTimersByTime(2999);
      expect(document.querySelector('.toast.success')).not.toBeNull();
      jest.advanceTimersByTime(1);
      expect(document.querySelector('.toast.success')).toBeNull();

      showToast('Info message');
      expect(document.querySelector('.toast.info')).toHaveTextContent('Info message');
    } finally {
      jest.useRealTimers();
    }
  });
});
