# Phân quyền dữ liệu

- Admin xem toàn bộ. Specialist xem danh bạ và cơ hội đã phân công nếu là người tạo hoặc người phụ trách; dữ liệu chưa có người phụ trách chỉ Admin xem. Hồ sơ và báo giá tiếp tục theo người tạo. Với CRM, người tạo không phải phụ trách chỉ có quyền xem; chỉ phụ trách hoặc Admin được sửa, thêm hoạt động và chuyển giai đoạn. Chỉ Admin được xóa hoặc đổi người phụ trách CRM.
- Danh bạ dùng `companies.owner_id` riêng, không ghi đè `created_by`. Gán danh bạ không chuyển quyền hồ sơ, báo giá hoặc cơ hội. Các danh bạ ảo chỉ Admin xem; Specialist có thể tiếp tục xem chứng nhận của mình theo quyền chứng nhận.
- Migration `20261215_company_assignee.sql` sao chép `created_by` hiện tại sang `owner_id` **một lần duy nhất** khi thêm cột, giữ nguyên quyền đang có; giá trị null vẫn chưa phân công. Các giá trị `created_by` đã từng bị ghi đè trước đây không thể khôi phục chỉ từ migration. SQLite tự nâng cấp tương tự. Migration không gán dựa trên tên.
- **Triển khai Supabase:** sao lưu và xác nhận môi trường, tạm dừng ghi trong cửa sổ bảo trì, chạy migration `20261214_company_owner.sql` nếu chưa có `created_by`, sau đó `20261215_company_assignee.sql`, kiểm tra schema/backfill và reload PostgREST, triển khai bản ứng dụng mới ngay, kiểm thử quyền trước khi mở ghi. Ứng dụng cũ vẫn ghi `created_by`; nếu tiếp tục sử dụng nó sau migration thì hai trường có thể lệch. Không rollback ứng dụng về bản cũ khi đang cho phép ghi mà chưa có kế hoạch đồng bộ. Không chạy migration lên production chỉ từ bản PR này.
- Tác vụ quét và gửi cảnh báo toàn hệ thống chỉ chạy bởi Admin hoặc cron có `CRON_SECRET` (Vercel gửi qua Authorization Bearer); cần cấu hình biến này cho lịch tự động.
- Phạm vi trên áp dụng dữ liệu nội bộ; nội dung xác minh công khai vẫn theo chính sách trang xác minh. Các bảng giá chung vẫn dùng chung để lập báo giá.

Kiểm tra: `node --test tests/role-isolation.test.cjs tests/dashboard-card.test.cjs`, `npx tsc --noEmit`, `npm run build`.
