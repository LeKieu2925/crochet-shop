import { NextResponse } from "next/server";
import { requireSignedInUser } from "@/lib/auth/permissions";
import { previewCouponForCart } from "@/services/promotion.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  try { if (!origin || new URL(origin).origin !== new URL(request.url).origin) return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 }); }
  catch { return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 }); }
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 2_000) return NextResponse.json({ error: "Dữ liệu mã giảm giá quá lớn." }, { status: 413 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Dữ liệu mã giảm giá không hợp lệ." }, { status: 400 }); }
  const code = body && typeof body === "object" ? (body as { code?: unknown }).code : null;
  if (typeof code !== "string" || code.length > 40) return NextResponse.json({ error: "Vui lòng nhập mã giảm giá hợp lệ." }, { status: 400 });
  const { user } = await requireSignedInUser("/cart");
  try { return NextResponse.json({ preview: await previewCouponForCart(user.id, code) }); }
  catch (error) {
    const reason = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: couponMessage(reason) }, { status: reason === "COUPON_SERVICE_UNAVAILABLE" ? 503 : 400 });
  }
}

function couponMessage(reason: string) {
  const messages: Record<string, string> = {
    COUPON_INVALID: "Mã giảm giá không tồn tại.", COUPON_DISABLED: "Mã giảm giá đã bị vô hiệu hóa.",
    COUPON_NOT_STARTED: "Mã giảm giá chưa đến thời gian áp dụng.", COUPON_EXPIRED: "Mã giảm giá đã hết hạn.",
    COUPON_USAGE_LIMIT: "Mã giảm giá đã hết lượt sử dụng.", COUPON_CUSTOMER_LIMIT: "Bạn đã sử dụng mã này đủ số lần cho phép.",
    COUPON_NO_ELIGIBLE_ITEMS: "Giỏ hàng không có sản phẩm thuộc phạm vi áp dụng mã.",
    COUPON_MINIMUM_NOT_MET: "Giá trị sản phẩm áp dụng chưa đạt mức tối thiểu.",
    COUPON_INVALID_DISCOUNT: "Không thể tính mức giảm giá của mã này.", CART_EMPTY: "Giỏ hàng đang trống.",
    CART_LINE_INVALID: "Số lượng trong giỏ không hợp lệ.", CART_PRODUCT_UNAVAILABLE: "Có sản phẩm không còn khả dụng.",
    COUPON_SERVICE_UNAVAILABLE: "Chưa thể kiểm tra mã giảm giá. Vui lòng thử lại.",
  };
  return messages[reason] ?? "Không thể áp dụng mã giảm giá. Hãy kiểm tra lại giỏ hàng và thử lại.";
}
