import { useCallback, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";

import { useRequireRole } from "../../features/auth/useRequireRole";
import { getSellerDeliveryCountsApi } from "../../features/seller/sellerDeliveryApi";
import Layout from "../layout/Layout";
import SellerHeader from "./SellerHeader";

const EMPTY_COUNTS = { preparing: 0, shipped: 0, delivered: 0 };

export default function SellerLayout() {
  const { user, hasAccess } = useRequireRole("SELLER");
  const [deliveryCounts, setDeliveryCounts] = useState(EMPTY_COUNTS);

  const refreshDeliveryCounts = useCallback(
    () =>
      getSellerDeliveryCountsApi()
        .then(setDeliveryCounts)
        // 개수는 보조 정보라 실패해도 화면을 막지 않는다.
        .catch(() => {}),
    [],
  );

  useEffect(() => {
    if (hasAccess) void refreshDeliveryCounts();
  }, [hasAccess, refreshDeliveryCounts]);

  return (
    <Layout header={<SellerHeader user={user} preparingCount={deliveryCounts.preparing} />}>
      {hasAccess ? <Outlet context={{ deliveryCounts, refreshDeliveryCounts }} /> : null}
    </Layout>
  );
}
