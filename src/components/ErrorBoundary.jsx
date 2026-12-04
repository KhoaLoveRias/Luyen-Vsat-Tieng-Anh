import { Component } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
    });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const errorMessage = this.state.error?.message || 'Lỗi không xác định khi hiển thị giao diện.';

    return (
      <div className="bg-study-canvas flex min-h-screen items-center justify-center p-4 sm:p-6">
        <section
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="error-boundary-title"
          aria-describedby="error-boundary-desc"
          className="card-3d relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-b-8 p-6 text-center shadow-2xl sm:p-8"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#FF4B4B] via-[#FF9600] to-[#FFC800]"
          />

          <div className="mx-auto mt-2 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B] icon-3d">
            <AlertTriangle className="h-8 w-8" strokeWidth={2.5} />
          </div>

          <h1
            id="error-boundary-title"
            className="mt-4 text-xl font-black tracking-tight text-[#3C3C3C] sm:text-2xl dark:text-slate-100"
          >
            Đã xảy ra sự cố hiển thị
          </h1>

          <p
            id="error-boundary-desc"
            className="mt-2 text-xs font-bold leading-relaxed text-[#777777] sm:text-sm dark:text-slate-400"
          >
            Ứng dụng vừa gặp lỗi ngoài ý muốn nên tạm dừng hiển thị để bảo vệ dữ liệu học tập của bạn.
          </p>

          <div className="mt-4 rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left text-xs font-semibold text-[#555555] break-words dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
            {errorMessage}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl btn-3d btn-3d-white px-4 text-xs font-extrabold text-[#3C3C3C] cursor-pointer sm:text-sm"
            >
              <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              <span>Thử lại</span>
            </button>

            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl btn-3d btn-3d-blue px-4 text-xs font-extrabold cursor-pointer sm:text-sm"
            >
              <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              <span>Tải lại trang</span>
            </button>
          </div>
        </section>
      </div>
    );
  }
}
