import { useEffect, useState } from "react";

import { getAuctionsApi } from "./auctionApi";

function useOngoingAuctionCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getAuctionsApi({ status: "ONGOING", page: 0, size: 1 })
      .then((page) => {
        if (!cancelled) setCount(page.pageInfo?.totalElements ?? 0);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return count;
}

export { useOngoingAuctionCount };
