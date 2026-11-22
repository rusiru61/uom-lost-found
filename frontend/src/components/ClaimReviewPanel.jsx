import {
  useEffect,
  useState,
} from "react";

import {
  approveClaim,
  getClaims,
  rejectClaim,
} from "../api/claims";

function ClaimReviewPanel({
  itemId,
}) {
  const [claims, setClaims] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  async function loadClaims() {
    try {
      const data =
        await getClaims(
          itemId
        );

      setClaims(
        data.items
      );
    } catch {
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClaims();
  }, [itemId]);

  async function handleApprove(
    claimId
  ) {
    await approveClaim(
      itemId,
      claimId
    );

    await loadClaims();
  }

  async function handleReject(
    claimId
  ) {
    await rejectClaim(
      itemId,
      claimId
    );

    await loadClaims();
  }

  if (loading) {
    return null;
  }

  if (claims.length === 0) {
    return null;
  }

  return (
    <div
      className="
        mt-10
        bg-white
        rounded-lg
        shadow
        p-6
      "
    >
      <h2 className="text-2xl font-bold mb-5">
        Ownership Claims
      </h2>

      <div className="space-y-4">
        {claims.map(
          (claim) => (
            <div
              key={claim.id}
              className="
                border
                rounded
                p-4
              "
            >
              <p className="mb-3">
                {claim.proof}
              </p>

              <p
                className="
                  text-sm
                  text-gray-500
                  mb-3
                "
              >
                Status:
                {" "}
                {claim.status}
              </p>

              {claim.status ===
                "pending" && (
                <div className="flex gap-3">

                  <button
                    onClick={() =>
                      handleApprove(
                        claim.id
                      )
                    }
                    className="
                      bg-green-600
                      hover:bg-green-700
                      text-white
                      px-4
                      py-2
                      rounded
                    "
                  >
                    Approve
                  </button>

                  <button
                    onClick={() =>
                      handleReject(
                        claim.id
                      )
                    }
                    className="
                      bg-red-600
                      hover:bg-red-700
                      text-white
                      px-4
                      py-2
                      rounded
                    "
                  >
                    Reject
                  </button>

                </div>
              )}

            </div>
          )
        )}
      </div>
    </div>
  );
}

export default ClaimReviewPanel;