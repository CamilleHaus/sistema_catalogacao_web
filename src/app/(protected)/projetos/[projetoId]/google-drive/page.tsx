"use client";

import { ExternalLink, FolderSync, Link2, RefreshCw, Unlink } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/app-shell";
import { PageMessage } from "@/components/page-message";
import { RoleGate } from "@/components/role-gate";
import { Badge, type BadgeTone, Button, Card, CardHeader, Input, ListRow, PageHeader, RowList } from "@/components/ui";
import { apiFetch } from "@/lib/api-client";
import { notifySuccess } from "@/lib/toast";
import { errorMessage } from "@/lib/work";
import { useAuthStore } from "@/stores/auth-store";
import type { DriveIntegrationStatus, DrivePendingItem, DriveSyncProgress, Project } from "@/types/domain";

/** Enquanto a sincronização roda, a página consulta o andamento neste intervalo. */
const POLL_MS = 3000;

const PENDING_BADGE: Record<DrivePendingItem["status"], { tone: BadgeTone; label: string }> = {
  ERRO: { tone: "danger", label: "Erro" },
  IGNORADO: { tone: "warning", label: "Ignorado" },
  AVISO: { tone: "neutral", label: "Aviso" },
};

export default function GoogleDrivePage() {
  const { projetoId } = useParams<{ projetoId: string }>();
  const user = useAuthStore((state) => state.user);
  const [project, setProject] = useState<Project | null>(null);
  const [status, setStatus] = useState<DriveIntegrationStatus | null>(null);
  const [pending, setPending] = useState<DrivePendingItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [changingFolder, setChangingFolder] = useState(false);
  const isAdmin = user?.papel === "ADMIN_EMPRESA";
  const canEdit = isAdmin || project?.permissao === "EDITAR";
  const integration = status?.integracao ?? null;
  const running = integration?.sincronizando ?? false;

  const fetchStatus = useCallback(
    () =>
      Promise.all([
        apiFetch<DriveIntegrationStatus>(`/projetos/${projetoId}/google-drive`),
        apiFetch<DrivePendingItem[]>(`/projetos/${projetoId}/google-drive/pendencias`),
      ]),
    [projetoId],
  );

  const loadStatus = useCallback(async () => {
    const [statusData, pendingData] = await fetchStatus();
    setStatus(statusData);
    setPending(pendingData);
    return statusData;
  }, [fetchStatus]);

  useEffect(() => {
    let active = true;
    Promise.all([apiFetch<Project>(`/projetos/${projetoId}`), fetchStatus()])
      .then(([projectData, [statusData, pendingData]]) => {
        if (!active) return;
        setProject(projectData);
        setStatus(statusData);
        setPending(pendingData);
      })
      .catch((caught: unknown) => active && setError(errorMessage(caught)));
    return () => {
      active = false;
    };
  }, [projetoId, fetchStatus]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      loadStatus()
        .then((data) => {
          if (data.integracao && !data.integracao.sincronizando) notifySuccess("Sincronização concluída.");
        })
        .catch((caught: unknown) => setError(errorMessage(caught)));
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [running, loadStatus]);

  async function act(action: () => Promise<unknown>, message?: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await loadStatus();
      if (message) notifySuccess(message);
      return true;
    } catch (caught: unknown) {
      setError(errorMessage(caught));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pasta = String(new FormData(event.currentTarget).get("pasta") ?? "").trim();
    const linked = await act(
      () => apiFetch(`/projetos/${projetoId}/google-drive`, { method: "PUT", body: JSON.stringify({ pasta }) }),
      "Pasta ligada. A primeira sincronização começou.",
    );
    if (linked) setChangingFolder(false);
  }

  function handleSync() {
    void act(() => apiFetch(`/projetos/${projetoId}/google-drive/sincronizar`, { method: "POST" }));
  }

  function handleUnlink() {
    if (!window.confirm("Desligar a pasta do Drive? As obras e arquivos já importados continuam no sistema.")) return;
    void act(() => apiFetch(`/projetos/${projetoId}/google-drive`, { method: "DELETE" }), "Pasta desligada.");
  }

  return (
    <RoleGate allow={["ADMIN_EMPRESA", "USUARIO"]}>
      <AppShell>
        <PageHeader
          eyebrow={project?.cliente.nome ?? "Projeto"}
          title={`Google Drive de ${project?.nome ?? "..."}`}
          description="Cada subpasta da pasta ligada vira uma obra, e os arquivos dentro dela viram fotos, certificados, assinaturas e anexos."
          backHref={`/projetos/${projetoId}/obras`}
          backLabel="Voltar para as obras"
        />

        {error && (
          <div className="mt-6">
            <PageMessage message={error} />
          </div>
        )}

        {status && !status.disponivel && (
          <Card className="mt-8">
            <CardHeader
              title="Integração não configurada"
              description="O servidor ainda não tem a chave da conta de serviço do Google. Peça ao responsável técnico para configurar GOOGLE_DRIVE_CREDENTIALS_FILE na API."
            />
          </Card>
        )}

        {status?.disponivel && integration && !changingFolder && (
          <Card className="mt-8">
            <CardHeader
              title={
                <a href={integration.pastaUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:underline">
                  {integration.pastaNome}
                  <ExternalLink aria-hidden className="size-3.5" />
                </a>
              }
              description={<SyncLine integration={integration} interval={status.intervaloMinutos} />}
              actions={
                <>
                  {canEdit && (
                    <Button icon={<RefreshCw className={running ? "size-4 animate-spin" : "size-4"} />} disabled={busy || running} onClick={handleSync}>
                      {running ? "Sincronizando..." : "Sincronizar agora"}
                    </Button>
                  )}
                  {isAdmin && (
                    <>
                      <Button variant="secondary" icon={<Link2 className="size-4" />} disabled={busy || running} onClick={() => setChangingFolder(true)}>
                        Trocar pasta
                      </Button>
                      <Button variant="dangerGhost" icon={<Unlink className="size-4" />} disabled={busy || running} onClick={handleUnlink}>
                        Desligar
                      </Button>
                    </>
                  )}
                </>
              }
            />
            {running && <SyncProgressMeter progress={integration.progresso} />}
            {integration.ultimoErro && (
              <div className="mt-4">
                <PageMessage message={integration.ultimoErro} />
              </div>
            )}
            <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Obras" value={integration.resumo.obras} />
              <Stat label="Arquivos importados" value={integration.resumo.arquivosImportados} />
              <Stat label="Ignorados" value={integration.resumo.ignorados} />
              <Stat label="Com erro" value={integration.resumo.erros} />
            </dl>
          </Card>
        )}

        {status?.disponivel && (!integration || changingFolder) && (
          <Card className="mt-8">
            <CardHeader
              title={integration ? "Trocar a pasta do projeto" : "Ligar uma pasta do Google Drive"}
              description={
                integration
                  ? "A nova pasta começa a sincronizar do zero. O que já foi importado continua no sistema."
                  : "Depois de ligada, a pasta é verificada sozinha e tudo o que entrar nela aparece no sistema."
              }
            />
            <ol className="mt-4 grid list-decimal gap-2 pl-5 text-sm text-ink-700">
              <li>
                No Google Drive, compartilhe a pasta com <strong className="break-all">{status.contaServico}</strong> como <strong>Leitor</strong>.
              </li>
              <li>
                Ligue a pasta do cliente (ex.: <code>MM_MARCOS E MARCIA</code>): se ela tiver uma subpasta <code>_PASTAS</code>, as obras são lidas de lá. Também dá para ligar direto a pasta que reúne as obras. Cada obra é uma subpasta no padrão <code>NÚMERO_CLIENTE_ARTISTA</code>, como <code>001_MM_PALATNIK</code>. Se a obra não existir, ela é criada; o artista é ligado se já estiver cadastrado.
              </li>
              <li>
                Os arquivos seguem o sufixo do nome: <code>_F</code> frente (foto principal), <code>_V</code> verso, <code>_ETQ</code> etiqueta, <code>_ASS</code> assinatura, <code>_CA</code> certificado. Os demais documentos viram anexos.
              </li>
            </ol>
            {isAdmin ? (
              <form className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={handleLink}>
                <div className="flex-1">
                  <Input label="Link da pasta" name="pasta" required minLength={10} maxLength={500} placeholder="https://drive.google.com/drive/folders/..." autoFocus={Boolean(integration)} />
                </div>
                <div className="flex gap-2">
                  {integration && (
                    <Button type="button" variant="secondary" disabled={busy} onClick={() => setChangingFolder(false)}>
                      Cancelar
                    </Button>
                  )}
                  <Button type="submit" icon={<FolderSync className="size-4" />} disabled={busy}>
                    {busy ? "Verificando..." : "Ligar pasta"}
                  </Button>
                </div>
              </form>
            ) : (
              <p className="mt-5 text-sm text-muted-foreground">Peça ao administrador da empresa para ligar a pasta deste projeto.</p>
            )}
          </Card>
        )}

        {integration && pending.length > 0 && (
          <section className="mt-8">
            <h2 className="text-base font-semibold tracking-tight">Pendências</h2>
            <p className="mt-1 text-sm text-muted-foreground">Corrija no Drive; na próxima sincronização eles são tentados de novo.</p>
            <div className="mt-4">
              <RowList>
                {pending.map((item) => (
                  <ListRow
                    key={`${item.tipo}-${item.id}`}
                    title={item.caminho}
                    detail={item.mensagem}
                    meta={<Badge tone={PENDING_BADGE[item.status].tone}>{PENDING_BADGE[item.status].label}</Badge>}
                  />
                ))}
              </RowList>
            </div>
          </section>
        )}
      </AppShell>
    </RoleGate>
  );
}

function SyncLine({ integration, interval }: { integration: NonNullable<DriveIntegrationStatus["integracao"]>; interval: number }) {
  if (integration.sincronizando) return <>Sincronizando agora...</>;
  const last = integration.ultimaSincronizacaoEm
    ? new Date(integration.ultimaSincronizacaoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
    : null;
  return <>{last ? `Última sincronização em ${last}` : "Ainda não sincronizada"}. Verificada a cada {interval} min.</>;
}

/** Barra do andamento: obras inteiras feitas mais a fração da obra atual. */
function SyncProgressMeter({ progress }: { progress: DriveSyncProgress | null }) {
  if (!progress || progress.obrasTotal === 0)
    return <p className="mt-4 text-sm text-muted-foreground">Lendo as pastas do Drive...</p>;
  const { obrasTotal, obrasFeitas, obraAtual, arquivosTotal, arquivosFeitos } = progress;
  const currentShare = arquivosTotal > 0 ? arquivosFeitos / arquivosTotal : 0;
  const done = obrasFeitas >= obrasTotal;
  const percent = Math.min(100, Math.round(((obrasFeitas + (done ? 0 : currentShare)) / obrasTotal) * 100));
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate text-ink-700">
          {done ? (
            "Finalizando..."
          ) : (
            <>
              Obra {Math.min(obrasFeitas + 1, obrasTotal)} de {obrasTotal}
              {obraAtual && <> · <strong className="font-medium">{obraAtual}</strong></>}
              {arquivosTotal > 0 && <> · arquivo {arquivosFeitos} de {arquivosTotal}</>}
            </>
          )}
        </span>
        <span className="shrink-0 font-semibold tabular-nums text-foreground">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Andamento da sincronização"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted"
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-surface-muted px-4 py-3">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums text-foreground">{value}</dd>
    </div>
  );
}
