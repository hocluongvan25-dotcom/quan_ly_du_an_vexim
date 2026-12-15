# Hành trình và phân công danh bạ

- Admin có thể lọc doanh nghiệp danh bạ chưa phân công và chọn người phụ trách từng bản ghi. Thao tác này cập nhật `companies.created_by`, trường quyền đang sử dụng; giá trị người tạo trước đó bị thay thế. Có thể bỏ phân công. Không tự động gán dữ liệu cũ.
- Quyền truy cập cơ hội, báo giá và hồ sơ được xét riêng; thay người phụ trách danh bạ không chuyển các quyền đó. Các bản ghi chưa phân công của danh bạ chỉ Admin xem.
- Màn hình doanh nghiệp nhóm cơ hội theo FDA/GACC và hiển thị từng cơ hội riêng. Các bước là sơ đồ tham khảo, không suy ra cơ hội đã hoàn thành dựa trên hồ sơ khác. Báo giá/hồ sơ hiện vẫn tìm theo tên, không phải liên kết ID đã xác nhận; cần kiểm tra trước khi thao tác. Dữ liệu nhìn thấy phụ thuộc quyền của người dùng.
- Báo giá có thể chọn cả khách hàng đã có chứng nhận (ví dụ gia hạn). Nhãn chứng nhận chỉ phản ánh dữ liệu người dùng được phép xem.

## Chưa triển khai

Đề nghị thanh toán độc lập chứng nhận/mã đăng ký; liên kết bằng ID giữa doanh nghiệp, cơ hội, báo giá và hồ sơ; cảnh báo trùng có xác nhận; quản lý công việc triển khai, duyệt và bàn giao theo từng dịch vụ; đồng bộ trạng thái có xác nhận; và đầy đủ quyền CRM theo người tạo hoặc người phụ trách. Những phần này cần thiết kế, migration và kiểm thử riêng trước khi triển khai production; không suy luận hay tự gộp dữ liệu cũ theo tên.
