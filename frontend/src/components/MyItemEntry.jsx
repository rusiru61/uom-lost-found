import { useState } from "react";

import { MyItemRow } from "./ActivityRows";
import RenewNotice from "./RenewNotice";

/** A row in My posts, with the renew button outside the row's link. */
function MyItemEntry({ item: initial }) {
  const [item, setItem] = useState(initial);

  return (
    <div className="space-y-2">
      <MyItemRow item={item} />
      <RenewNotice item={item} onRenewed={(r) => setItem({ ...item, ...r })} />
    </div>
  );
}

export default MyItemEntry;