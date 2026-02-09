import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../../config/api";
import type { Visit } from "../../types";

export function VisitDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: visit, isLoading } = useQuery<Visit>({
    queryKey: ["visit-detail", id],
    queryFn: async () => {
      const { data } = await api.get(`/visits/${id}`);
      return data;
    },
  });

  const { data: imageUrls } = useQuery<Record<string, string>>({
    queryKey: ["evidence-urls", id],
    queryFn: async () => {
      const { data } = await api.get(`/visits/${id}/evidence/urls`);
      return data;
    },
    enabled: Boolean(visit?.evidence_media?.length),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!visit) return <p>Visit not found</p>;

  const canComplain =
    visit.status === "completed" &&
    visit.completed_at &&
    Date.now() - new Date(visit.completed_at).getTime() < 24 * 60 * 60 * 1000;

  return (
    <div className="max-w-3xl">
      <div className="flex justify-between items-start mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Visit Details</h1>
        <div className="flex gap-2">
          {visit.status === "completed" && (
            <>
              <a
                href={`/api/v1/visits/${visit.id}/evidence/pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 bg-primary-600 text-white text-sm rounded hover:bg-primary-700"
              >
                Download PDF
              </a>
              <a
                href={`/api/v1/visits/${visit.id}/evidence/zip`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 border text-sm rounded hover:bg-gray-50"
              >
                Download ZIP
              </a>
            </>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 space-y-6">
        {/* Visit info */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Job</p>
            <p className="font-medium">{visit.job?.title ?? "—"}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Site</p>
            <p className="font-medium">{visit.job?.site?.name ?? "—"}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Date</p>
            <p className="font-medium">{visit.scheduled_date}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Status</p>
            <span
              className={`inline-block px-2 py-1 rounded-full text-xs ${
                visit.status === "completed"
                  ? "bg-green-100 text-green-800"
                  : visit.status === "in_progress"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-blue-100 text-blue-800"
              }`}
            >
              {visit.status}
            </span>
          </div>
        </div>

        {/* Evidence media */}
        {visit.evidence_media && visit.evidence_media.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-3">Evidence Photos</h3>
            <div className="grid grid-cols-2 gap-4">
              {["before", "after"].map((phase) => (
                <div key={phase}>
                  <p className="text-sm font-medium text-gray-600 mb-2 capitalize">{phase}</p>
                  <div className="flex gap-2">
                    {visit.evidence_media
                      ?.filter((m) => m.phase === phase)
                      .map((m) => (
                        <div key={m.id} className="w-32 h-32 bg-gray-100 rounded border overflow-hidden">
                          {imageUrls?.[m.id] ? (
                            <img
                              src={imageUrls[m.id]}
                              alt={m.original_filename}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                              {m.original_filename}
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Client absent */}
        {visit.client_absent && (
          <div className="bg-yellow-50 border border-yellow-200 rounded p-4">
            <p className="text-sm font-medium text-yellow-800">Client was absent</p>
            <p className="text-sm text-yellow-700 mt-1">{visit.client_absent_reason}</p>
          </div>
        )}

        {/* Notes */}
        {visit.notes && (
          <div>
            <p className="text-sm text-gray-500">Notes</p>
            <p className="text-gray-700">{visit.notes}</p>
          </div>
        )}

        {/* Complaint button */}
        {canComplain && (
          <div className="pt-4 border-t">
            <button
              onClick={() => navigate(`/client/visit/${visit.id}/complaint`)}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              File a Complaint
            </button>
            <p className="text-xs text-gray-500 mt-1">
              You have 24 hours from visit completion to file a complaint.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
