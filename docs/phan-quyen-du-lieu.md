# Phân quyền dữ liệu

- Admin xem toàn bộ dữ liệu. Specialist chỉ xem hồ sơ, hợp đồng dịch vụ, báo giá và doanh nghiệp do mình tạo; cơ hội CRM chỉ hiển thị với Owner hiện tại. Các thống kê, thông báo, PDF, API chi tiết và thao tác ghi dùng cùng phạm vi. Khi đổi Owner CRM, quyền xem cơ hội chuyển theo Owner mới.
- Doanh nghiệp chưa có người tạo, lead tư vấn chưa được phân công và cơ hội chưa có Owner chỉ dành cho Admin. Lead hiện chưa có chức năng giao cho nhân viên; Admin có thể tạo cơ hội CRM và gán Owner. Những hồ sơ cũ đã có `created_by` tiếp tục thuộc người tạo. Các doanh nghiệp cũ không có thông tin chủ sở hữu sẽ không tự gán dựa trên tên để tránh nhầm lẫn; Admin vẫn xem được.
- Hợp đồng tự sinh khi chốt cơ hội dùng người thực hiện thao tác làm người tạo, không tự chuyển quyền theo Owner CRM. Cần có cơ chế giao hợp đồng riêng nếu muốn phân công khác người tạo.
- Doanh nghiệp hiển thị từ hồ sơ được giới hạn theo hồ sơ được xem; thông tin danh bạ doanh nghiệp có chủ sở hữu riêng, không tự cấp quyền xem thông tin danh bạ chỉ vì trùng tên.
- Trước khi triển khai ứng dụng với Supabase hiện có, chạy migration `supabase/migrations/20261214_company_owner.sql` trên đúng dự án. SQLite tự nâng cấp. Migration chỉ thêm cột nullable, không sửa/xóa dữ liệu; chưa tự điền chủ sở hữu cho doanh nghiệp cũ. Cần phân công dữ liệu cũ qua quy trình quản trị sau khi xác minh. Không có migration nào được tự động áp dụng trên production từ nhánh này.
- Tác vụ quét và gửi cảnh báo toàn hệ thống chỉ chạy bởi Admin hoặc cron có `CRON_SECRET` (Vercel gửi qua Authorization Bearer); cần cấu hình biến này cho lịch tự động.
- Phạm vi trên áp dụng dữ liệu nội bộ; nội dung xác minh công khai vẫn theo chính sách trang xác minh. Các bảng giá chung vẫn dùng chung để lập báo giá.

Kiểm tra: `node --test tests/role-isolation.test.cjs tests/dashboard-card.test.cjs`, `npx tsc --noEmit`, `npm run build`.
