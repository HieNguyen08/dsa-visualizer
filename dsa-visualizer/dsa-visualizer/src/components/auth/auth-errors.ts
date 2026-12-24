/** Messages for the `error` codes next-auth and our own callbacks put in the URL. */
const MESSAGES: Record<string, string> = {
  CredentialsSignin: 'Email hoặc mật khẩu không đúng.',
  RateLimited: 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng đợi 15 phút rồi thử lại.',
  SessionRequired: 'Bạn cần đăng nhập để xem trang này.',
  OAuthAccountNotLinked:
    'Email này đã có tài khoản trên DSA Visualizer và chưa liên kết với dịch vụ bạn vừa chọn, hoặc tài khoản đã bị khóa. Hãy đăng nhập bằng cách bạn đã dùng trước đây.',
  EmailNotVerified:
    'Dịch vụ bạn chọn chưa xác minh địa chỉ email của bạn. Xác minh email chính ở đó rồi đăng nhập lại.',
  AccessDenied: 'Đăng nhập bị từ chối. Có thể email của bạn chưa được xác minh.',
  Configuration: 'Máy chủ đăng nhập đang được cấu hình sai. Vui lòng thử lại sau.',
  Verification: 'Liên kết đăng nhập đã hết hạn hoặc đã được dùng.',
  OAuthSignin: 'Không mở được trang đăng nhập của dịch vụ bên ngoài. Vui lòng thử lại.',
  OAuthCallback: 'Dịch vụ bên ngoài không hoàn tất đăng nhập. Vui lòng thử lại.',
  OAuthCreateAccount: 'Không tạo được tài khoản từ dịch vụ bên ngoài. Vui lòng thử lại.',
  Callback: 'Đăng nhập không hoàn tất. Vui lòng thử lại.',
};

export const authErrorMessage = (code: unknown): string =>
  (typeof code === 'string' && Object.hasOwn(MESSAGES, code) && MESSAGES[code]) ||
  'Đăng nhập không thành công. Vui lòng thử lại.';
