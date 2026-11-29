import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  AlertDialog, AppShell, Badge, Banner, Button, Card, EmptyState, Heading, Lightbox,
  SideNav, SideNavItem, Spinner, Table, Text, TextInput, Theme,
} from "@astryxdesign/core";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";
import { ApiError, request } from "./http";
import "./styles.css";

const sections = {
  "/overview": "运营总览", "/users": "用户", "/albums": "相册", "/groups": "分组",
  "/moderation/tasks": "图片复核", "/reports": "举报", "/audit-logs": "审计日志",
} as const;
type Section = keyof typeof sections;
type RecordRow = {
  id: string; title?: string; status?: string; reason?: string; action?: string; target?: string;
  owner_id?: string; target_id?: string; target_kind?: string; created_at?: number; used_bytes?: number;
  quota_bytes?: number; storage_bytes?: number; last_seen?: number;
  albums?: RecordRow[]; groups?: RecordRow[]; photos?: Photo[]; photo?: Photo;
};
type Photo = {
  id: string; image_url: string; moderation: string; visibility: string; uploaded_at: number;
  uploader_id: string; album_id: string;
};
type Stats = Record<string, boolean | number>;
type Action = { label: string; description: string; path: string; method?: string; data?: unknown };

const statusNames: Record<string, string> = {
  active: "正常", under_review: "复审中", deleted: "已删除", disabled: "已停用",
  open: "待处理", resolved: "已处理", visible: "可展示", taken_down: "已下架",
  owner_only: "仅上传者可见", removed: "已移除", pending: "审核中", pass: "已通过",
  risky: "有风险", review: "需复核", manual_approved: "人工通过", manual_rejected: "人工拒绝",
  check_failed: "审核异常", process_failed: "处理失败", processing: "处理中",
  album: "相册", group: "分组", photo: "图片", attempts_or_window: "超时或达到重试上限",
  operator: "运营下架", openid_expired: "微信访问窗口已过", rejected: "微信拒绝请求",
};
const time = (stamp = 0) => stamp ? new Date(stamp * 1000).toLocaleString("zh-CN") : "—";
const bytes = (n = 0) => n >= 1024 ** 3 ? (n / 1024 ** 3).toFixed(2) + " GB" : (n / 1024 ** 2).toFixed(1) + " MB";

function status(value = "") {
  const variant = ["visible", "active", "pass", "approved"].includes(value) ? "success"
    : ["under_review", "open", "owner_only", "review"].includes(value) ? "warning"
    : ["removed", "disabled", "taken_down", "risky"].includes(value) ? "error" : "gray";
  return <Badge variant={variant} label={statusNames[value] ?? value} />;
}

function Dashboard() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [section, setSection] = useState<Section>("/overview");
  const [selected, setSelected] = useState("");
  const [offset, setOffset] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [stats, setStats] = useState<Stats>();
  const [rows, setRows] = useState<RecordRow[]>();
  const [detail, setDetail] = useState<RecordRow>();
  const [lightbox, setLightbox] = useState<Photo>();
  const [action, setAction] = useState<Action>();

  useEffect(() => {
    const controller = new AbortController();
    request<Stats>("/overview", "GET", undefined, controller.signal).then((value) => {
      setLoggedIn(true); setStats(value);
    }).catch((err: Error) => {
      if (err.name !== "AbortError") { setLoggedIn(false); if (!(err instanceof ApiError && err.status === 401)) setError(err.message); }
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    const controller = new AbortController();
    const load = section === "/overview"
      ? request<Stats>(section, "GET", undefined, controller.signal).then(setStats)
      : selected
        ? request<RecordRow>(section + "/" + selected, "GET", undefined, controller.signal).then(setDetail)
        : request<RecordRow[]>(section + "?offset=" + offset, "GET", undefined, controller.signal).then(setRows);
    load.catch((err: Error) => {
      if (err.name === "AbortError") return;
      if (err instanceof ApiError && err.status === 401) setLoggedIn(false);
      else setError(err.message);
    });
    return () => controller.abort();
  }, [loggedIn, section, selected, offset, refresh]);

  function switchTo(next: Section, id = "") {
    setSection(next); setSelected(id); setOffset(0); setDetail(undefined); setRows(undefined);
    setError(""); setLightbox(undefined);
  }
  async function login(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { await request("/login", "POST", { password }); setPassword(""); setLoggedIn(true); }
    catch (err) { setError(err instanceof ApiError && err.status === 401 ? "密码不正确" : (err as Error).message); }
    finally { setBusy(false); }
  }
  async function confirm() {
    if (!action || busy) return;
    setBusy(true); setError("");
    try {
      await request(action.path, action.method ?? "POST", action.data);
      setAction(undefined); setRefresh((value) => value + 1);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setLoggedIn(false);
      else setError((err as Error).message);
      setAction(undefined);
    } finally { setBusy(false); }
  }
  async function logout() {
    try { await request("/logout", "POST"); setLoggedIn(false); switchTo("/overview"); }
    catch (err) {
      if (err instanceof ApiError && err.status === 401) setLoggedIn(false);
      else setError((err as Error).message);
    }
  }

  if (loggedIn === null) return <div className="center"><Spinner aria-label="正在连接" /></div>;
  if (!loggedIn) return <main className="center"><Card className="login">
    <Heading level={1}>班级相册</Heading>
    <Text color="secondary">运营后台</Text>
    {error && <Banner status="error" title={error} />}
    <form onSubmit={login}>
      <TextInput type="password" label="运营密码" value={password} onChange={setPassword} isRequired />
      <Button label="登录" type="submit" isLoading={busy} />
    </form>
  </Card></main>;

  const collectionAction = (row: RecordRow) => {
    const closed = row.status === "under_review";
    setAction({ label: closed ? "恢复开放" : "临时关闭",
      description: closed ? "恢复后用户将获得新的媒体链接。" : "立即停发媒体链接并使已签发链接失效。",
      path: section + "/" + row.id + (closed ? "/activate" : "/under-review") });
  };
  const photoGrid = (photos: Photo[] = []) => photos.length ? <div className="photos">
    {photos.map((photo) => <Card key={photo.id} className="photo">
      {photo.image_url && <button className="preview-button" onClick={() => setLightbox(photo)}>
        <img src={photo.image_url} alt="查看上传照片" loading="lazy" />
      </button>}
      <div className="photo-caption">{status(photo.visibility)}{status(photo.moderation)}</div>
      <Text size="sm" color="secondary">{time(photo.uploaded_at)}</Text>
      {["visible", "owner_only"].includes(photo.visibility) && <Button label="下架" variant="secondary" size="sm"
        onClick={() => setAction({ label: "下架图片", description: "暂停展示并加入人工复核队列。",
          path: "/photos/" + photo.id + "/take-down" })} />}
    </Card>)}
  </div> : <EmptyState title="暂无照片" isCompact />;

  const basicRows = (records: RecordRow[], type: Section) => records.length
    ? <div className="table-scroll"><Table idKey="id" data={records} columns={[
        { key: "title", header: type === "/users" ? "用户编号" : "名称", renderCell: (row) =>
          <Button label={row.title || row.id} variant="ghost" size="sm" onClick={() => switchTo(type, row.id)} /> },
        { key: "status", header: "状态", renderCell: (row) => status(row.status) },
        { key: "created_at", header: "创建时间", renderCell: (row) => time(row.created_at) },
        { key: "used_bytes", header: "已用空间", renderCell: (row) => row.used_bytes === undefined && row.storage_bytes == null ? "—" : bytes(row.used_bytes ?? row.storage_bytes) },
      ]} hasHover /></div> : <EmptyState title="暂无记录" isCompact />;

  function content(): ReactNode {
    if (section === "/overview") {
      if (!stats) return <Spinner aria-label="正在加载总览" />;
      const metrics = [
        ["用户总数", "users"], ["今日新增用户", "new_users"], ["今日活跃", "active_users"],
        ["相册", "albums"], ["新增相册", "new_albums"], ["分组", "groups"], ["照片", "photos"],
        ["今日新增照片", "new_photos"], ["存储用量", "storage_bytes"], ["接近容量上限", "near_quota"],
        ["待复核图片", "pending_reviews"], ["待处理举报", "pending_reports"],
        ["复审中相册", "closed_albums"], ["复审中分组", "closed_groups"],
        ["审核异常", "review_errors"], ["异步任务", "queued_jobs"],
      ];
      return <>
        <Card className="toolbar"><div><Heading level={2}>图片上传</Heading>
          <Text color="secondary">{stats.uploads_enabled ? "当前接受新上传" : "当前已暂停上传"}</Text></div>
          <Button label={stats.uploads_enabled ? "暂停上传" : "恢复上传"} variant="secondary"
            onClick={() => setAction({ label: stats.uploads_enabled ? "暂停上传" : "恢复上传",
              description: "此操作适用于全部相册，已上传图片继续处理。", path: "/upload-setting",
              method: "PUT", data: { enabled: !stats.uploads_enabled } })} />
        </Card>
        <div className="metrics">{metrics.map(([label, key]) => <Card key={key} className="metric">
          <Text color="secondary">{label}</Text>
          <Heading level={3}>{key === "storage_bytes" ? bytes(Number(stats[key])) : Number(stats[key] ?? 0).toLocaleString("zh-CN")}</Heading>
        </Card>)}</div>
      </>;
    }
    if (selected) {
      if (!detail) return <Spinner aria-label="正在加载详情" />;
      return <>
        <Card className="toolbar"><div><Heading level={2}>{detail.title || detail.id}</Heading>
          {status(detail.status)}</div>
          {section === "/users" ? <Button label={detail.status === "disabled" ? "启用用户" : "停用用户"} variant="secondary"
            onClick={() => setAction({ label: detail.status === "disabled" ? "启用用户" : "停用用户",
              description: "停用会撤销该用户的现有会话。", path: "/users/" + selected + (detail.status === "disabled" ? "/enable" : "/disable") })} />
            : detail.status !== "deleted" && <Button label={detail.status === "under_review" ? "恢复开放" : "临时关闭"} variant="secondary" onClick={() => collectionAction(detail)} />}
        </Card>
        {section === "/users" && <>
          <Text>容量 {bytes(detail.used_bytes)} / {bytes(detail.quota_bytes)} · 最后活动 {time(detail.last_seen)}</Text>
          <Heading level={3}>创建的分组</Heading>{basicRows(detail.groups ?? [], "/groups")}
        </>}
        {(section === "/users" || section === "/groups") && <><Heading level={3}>{section === "/groups" ? "包含的相册" : "创建的相册"}</Heading>{basicRows(detail.albums ?? [], "/albums")}</>}
        {section !== "/groups" && <><Heading level={3}>照片</Heading>{photoGrid(detail.photos)}</>}
      </>;
    }
    if (!rows) return <Spinner aria-label="正在加载列表" />;
    if (section === "/moderation/tasks") return rows.length ? <div className="reviews">{rows.map((row) => <Card key={row.id} className="review">
      {row.photo?.image_url && <button className="preview-button" onClick={() => setLightbox(row.photo)}>
        <img src={row.photo.image_url} alt="查看待复核照片" loading="lazy" />
      </button>}
      <Heading level={3}>{statusNames[row.reason ?? ""] ?? row.reason}</Heading>
      <Text color="secondary">{time(row.created_at)}</Text>
      <div className="actions">
        {(["approve", "reject"] as const).map((choice) => <Button key={choice} label={choice === "approve" ? "通过" : "拒绝"} variant="secondary"
          onClick={() => setAction({ label: choice === "approve" ? "通过图片" : "拒绝图片", description: choice === "approve" ? "批准后可在开放相册中展示。" : "标记为违规移除。",
            path: "/moderation/tasks/" + row.id + "/" + choice })} />)}
      </div>
    </Card>)}</div> : <EmptyState title="没有待复核图片" />;
    if (section === "/reports" || section === "/audit-logs") return rows.length ? <div className="table-scroll"><Table idKey="id" data={rows} columns={section === "/reports" ? [
      { key: "target_kind", header: "对象", renderCell: (row) => statusNames[row.target_kind ?? ""] },
      { key: "target_id", header: "对象编号", renderCell: (row) => ["album", "group"].includes(row.target_kind ?? "")
        ? <Button label={row.target_id ?? "查看"} size="sm" variant="ghost" onClick={() => switchTo(row.target_kind === "album" ? "/albums" : "/groups", row.target_id)} /> : row.target_id },
      { key: "reason", header: "原因" },
      { key: "status", header: "状态", renderCell: (row) => status(row.status) },
      { key: "id", header: "操作", renderCell: (row) => row.status === "open" ? <Button label="标记已处理" size="sm" variant="secondary"
        onClick={() => setAction({ label: "标记已处理", description: "此条举报将归档到已处理列表。",
          path: "/reports/" + row.id + "/resolve" })} /> : "—" },
    ] : [
      { key: "action", header: "操作" }, { key: "target", header: "对象" },
      { key: "created_at", header: "时间", renderCell: (row) => time(row.created_at) },
    ]} /></div> : <EmptyState title="暂无记录" />;
    return basicRows(rows, section);
  }

  return <AppShell sideNav={<SideNav header={<div className="nav-title">班级相册</div>}
     footer={<Button label="退出登录" variant="ghost" onClick={logout} />}>
      {Object.entries(sections).map(([path, label]) => <SideNavItem key={path} label={label} isSelected={path === section} onClick={() => switchTo(path as Section)} />)}
    </SideNav>}>
    <section className="workspace">
      <header className="toolbar"><Heading level={1}>{sections[section]}</Heading>
        <div className="actions">
          {selected && <Button label="返回列表" variant="ghost" onClick={() => switchTo(section)} />}
          <Button label="刷新" variant="secondary" onClick={() => { setError(""); setRefresh((n) => n + 1); }} />
        </div>
      </header>
      {error && <Banner status="error" title={error} />}
      {content()}
      {rows && !selected && section !== "/overview" && (offset > 0 || rows.length === 50) &&
        <div className="actions"><Button label="上一页" variant="secondary" isDisabled={!offset}
          onClick={() => { setRows(undefined); setOffset((n) => Math.max(0, n - 50)); }} />
          <Button label="下一页" variant="secondary" isDisabled={rows.length < 50}
            onClick={() => { setRows(undefined); setOffset((n) => n + 50); }} /></div>}
    </section>
    {action && <AlertDialog isOpen onOpenChange={(open) => { if (!open && !busy) setAction(undefined); }}
      title={action.label} description={action.description} cancelLabel="取消" actionLabel="确认" isActionLoading={busy}
      onAction={confirm} />}
    {lightbox && <Lightbox isOpen onOpenChange={(open) => { if (!open) setLightbox(undefined); }}
      media={{ src: lightbox.image_url, alt: "用户上传的照片" }} hasZoom />}
  </AppShell>;
}

createRoot(document.getElementById("root")!).render(<Theme theme={neutralTheme} mode="system"><Dashboard /></Theme>);
