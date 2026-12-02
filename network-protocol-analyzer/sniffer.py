# -*- coding: utf-8 -*-
"""
计算机网络课程项目：协议分析器（题目 A）

功能：
  1. Windows / Linux 环境下运行，基于 Tkinter 提供图形显示界面；
  2. 数据采集：调用 Scapy 实时捕获 Ethernet 数据帧；
  3. 解析 Ethernet 帧的各字段信息（目的 MAC、源 MAC、帧类型）；
  4. 解析 IP 数据报首部的各字段信息（版本、首部长度、TTL、协议、校验和等）；
  5. 基于 MAC 地址和 IP 地址的数据包过滤；
  6. 解析 ICMP 报文：回显请求 / 回显应答 / 超时 / 目的不可达 4 种消息。

运行方式：
  - 需要管理员/root 权限（抓包权限）；
  - Windows 需先安装 Npcap（https://npcap.com），并勾选
    “Install Npcap in WinPcap API-compatible Mode”；
  - Linux 直接 sudo python sniffer.py 运行；
  - 依赖：pip install scapy
"""

import queue
import threading
import time
# GUI 库延迟容错导入：解析与过滤逻辑可以在无图形环境下单独测试；
# 若真正启动界面时缺少 tkinter，会在 main() 中给出明确提示
try:
    import tkinter as tk
    from tkinter import ttk, messagebox
except ImportError:
    tk = None
    ttk = None
    messagebox = None

from scapy.all import (
    Ether, IP, ICMP, ARP, IPv6,
    sniff, get_if_list, get_if_addr,
)

# ---------------------------------------------------------------------------
# 一、协议字段对照表（把数字翻译成人类可读的含义）
# ---------------------------------------------------------------------------

# Ethernet 帧中“类型”字段的常见取值（EtherType）
ETH_TYPE_NAMES = {
    0x0800: "IPv4 数据报",
    0x0806: "ARP 报文",
    0x86DD: "IPv6 数据报",
}

# IP 首部“协议”字段的常见取值（RFC 1700）
IP_PROTO_NAMES = {
    1: "ICMP",
    6: "TCP",
    17: "UDP",
}

# ICMP 类型/代码 → 消息含义。本项目要求至少解析 4 种：
#   回显请求(8/0)、回显应答(0/0)、超时(11/0 或 11/1)、目的不可达(3/*)
ICMP_TYPE_NAMES = {
    0: "回显应答 (Echo Reply)",
    3: "目的不可达 (Destination Unreachable)",
    8: "回显请求 (Echo Request)",
    11: "超时 (Time Exceeded)",
}

# “目的不可达”代码的细分含义（评分加分项）
ICMP_CODE3_NAMES = {
    0: "网络不可达",
    1: "主机不可达",
    2: "协议不可达",
    3: "端口不可达",
    4: "需要进行分片但设置了不分片位",
}
# “超时”代码的细分含义
ICMP_CODE11_NAMES = {
    0: "传输中 TTL 超时",
    1: "分片重组超时",
}


# ---------------------------------------------------------------------------
# 二、协议解析模块：把一个 Scapy 数据包对象拆解成“字段名 → 值”的字典
# ---------------------------------------------------------------------------

def parse_ethernet(pkt):
    """解析 Ethernet 帧（第 2 层，数据链路层）。

    Ethernet II 帧结构：目的 MAC(6B) | 源 MAC(6B) | 类型(2B) | 数据(46~1500B) | FCS(4B)
    """
    eth = pkt[Ether]
    eth_type = _safe_int(eth.type)
    fields = [
        ("目的 MAC 地址", eth.dst),
        ("源 MAC 地址", eth.src),
        ("帧类型 (EtherType)", "0x%04X (%s)" % (eth_type, ETH_TYPE_NAMES.get(eth_type, "其他/未知"))),
    ]
    return fields


def _safe_int(value, default=0):
    """容错取整：scapy 中未计算的字段（如手工构造包的 ihl/len/chksum）可能为 None。"""
    try:
        return int(value) if value is not None else default
    except (TypeError, ValueError):
        return default


def parse_ip(pkt):
    """解析 IP 数据报首部（第 3 层，网络层）。

    IPv4 首部结构（大端）：
      版本(4bit) | 首部长度(4bit) | 服务类型(8bit) | 总长度(16bit)
      标识(16bit) | 标志(3bit) | 片偏移(13bit)
      生存时间 TTL(8bit) | 协议(8bit) | 首部校验和(16bit)
      源 IP 地址(32bit) | 目的 IP 地址(32bit) | 可选字段+填充
    """
    ip = pkt[IP]
    proto = _safe_int(ip.proto)
    ihl = _safe_int(ip.ihl, default=5)          # 未计算时按标准 20 字节处理
    chksum = _safe_int(ip.chksum, default=None)
    fields = [
        ("版本 (Version)", str(_safe_int(ip.version, default=4))),
        ("首部长度 (IHL)", "%d 字节 (%d × 32bit)" % (ihl * 4, ihl)),
        ("服务类型 (ToS)", "0x%02X" % _safe_int(ip.tos)),
        ("总长度 (Total Length)", "%d 字节" % _safe_int(ip.len)),
        ("标识 (Identification)", "0x%04X" % _safe_int(ip.id)),
        ("标志 (Flags)", str(ip.flags)),
        ("片偏移 (Fragment Offset)", "%d 字节" % (_safe_int(ip.frag) * 8)),
        ("生存时间 (TTL)", str(_safe_int(ip.ttl))),
        ("协议 (Protocol)", "%d (%s)" % (proto, IP_PROTO_NAMES.get(proto, "其他"))),
        ("首部校验和 (Header Checksum)", "0x%04X" % chksum if chksum else "未计算/无"),
        ("源 IP 地址", ip.src),
        ("目的 IP 地址", ip.dst),
    ]
    return fields


def parse_icmp(pkt):
    """解析 ICMP 报文（网络层辅助协议，IP 协议号 = 1）。

    ICMP 报文结构：类型(8bit) | 代码(8bit) | 校验和(16bit) | 首部其余字段(32bit) | 数据
    本项目重点解析 4 种消息：回显请求、回显应答、超时、目的不可达。
    """
    icmp = pkt[ICMP]
    itype, icode = _safe_int(icmp.type), _safe_int(icmp.code)

    # 按类型给出中文含义，代码细分含义作为补充说明
    type_name = ICMP_TYPE_NAMES.get(itype, "其他类型")
    if itype == 3:
        type_name += " - " + ICMP_CODE3_NAMES.get(icode, "其他")
    elif itype == 11:
        type_name += " - " + ICMP_CODE11_NAMES.get(icode, "其他")

    fields = [
        ("类型 (Type)", "%d → %s" % (itype, type_name)),
        ("代码 (Code)", str(icode)),
        ("校验和 (Checksum)", "0x%04X" % _safe_int(icmp.chksum) if icmp.chksum else "未计算/无"),
    ]
    # 回显请求/应答额外携带“标识符 + 序列号”（ping 用它们匹配请求与应答）
    if itype in (0, 8):
        fields.append(("标识符 (Identifier)", "0x%04X" % _safe_int(icmp.id)))
        fields.append(("序列号 (Sequence)", str(_safe_int(icmp.seq))))
    return fields


def parse_packet(pkt):
    """总解析入口：把任意捕获到的包拆成 (协议摘要, 分层字段列表)。

    采用“逐层向下剥离”的思路，与协议栈封装顺序一致：
      Ethernet → IP → ICMP
    对不支持的包（如 ARP、IPv6、TCP/UDP）也给出 Ethernet 层信息，保证程序健壮性。
    """
    sections = [("=== Ethernet 帧 ===", parse_ethernet(pkt))]
    summary_proto = ETH_TYPE_NAMES.get(int(pkt[Ether].type), "其他")

    if IP in pkt:
        sections.append(("=== IP 数据报首部 ===", parse_ip(pkt)))
        proto = int(pkt[IP].proto)
        summary_proto = IP_PROTO_NAMES.get(proto, "IP(%d)" % proto)

        if ICMP in pkt:
            sections.append(("=== ICMP 报文 ===", parse_icmp(pkt)))

    # 生成显示用的一行摘要
    if IP in pkt:
        summary = "%s  %s → %s" % (summary_proto, pkt[IP].src, pkt[IP].dst)
        if ICMP in pkt:
            summary += "  ICMP类型=%d(%s)" % (
                int(pkt[ICMP].type),
                ICMP_TYPE_NAMES.get(int(pkt[ICMP].type), "其他"),
            )
    else:
        summary = summary_proto

    return summary_proto, summary, sections


def format_detail(sections):
    """把分层字段列表格式化为多行文本，用于右下角详情面板显示。"""
    lines = []
    for title, fields in sections:
        lines.append(title)
        for name, value in fields:
            lines.append("    %-28s : %s" % (name, value))
        lines.append("")
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# 三、过滤模块：基于 MAC 地址和 IP 地址的数据包过滤
# ---------------------------------------------------------------------------

def make_filter(src_mac, dst_mac, src_ip, dst_ip):
    """构造一个过滤函数。输入为界面上的 4 个过滤条件（空字符串 = 不过滤）。

    返回的函数对每个捕获到的包做检查，全部条件都满足才返回 True（AND 逻辑）。
    地址比较统一转成小写，避免大小写造成的误判。
    """
    src_mac = src_mac.strip().lower()
    dst_mac = dst_mac.strip().lower()
    src_ip = src_ip.strip()
    dst_ip = dst_ip.strip()

    def match(pkt):
        if src_mac and pkt[Ether].src.lower() != src_mac:
            return False
        if dst_mac and pkt[Ether].dst.lower() != dst_mac:
            return False
        if src_ip and (IP not in pkt or pkt[IP].src != src_ip):
            return False
        if dst_ip and (IP not in pkt or pkt[IP].dst != dst_ip):
            return False
        return True

    return match


# ---------------------------------------------------------------------------
# 四、图形界面模块（Tkinter）
# ---------------------------------------------------------------------------

class ProtocolAnalyzerApp:
    """主窗口：工具栏 + 过滤栏 + 数据包列表 + 详情面板 + 状态栏。"""

    def __init__(self, root):
        self.root = root
        root.title("协议分析器 - 计算机网络课程项目")
        root.geometry("1050x680")

        # 捕获线程与队列：抓包在后台线程进行，通过队列把包交给主线程刷新界面
        self.capture_thread = None
        self.stop_event = threading.Event()
        self.packet_queue = queue.Queue()
        self.packet_count = 0
        self.displayed_count = 0
        self.detail_cache = {}                            # 序号 → 详情文本 的缓存
        self.active_filter = make_filter("", "", "", "")  # 默认不过滤

        self._build_toolbar()
        self._build_filter_bar()
        self._build_packet_list()
        self._build_detail_panel()
        self._build_statusbar()

        root.after(100, self._poll_queue)   # 启动界面刷新定时器
        root.protocol("WM_DELETE_WINDOW", self._on_close)

    # ---- 界面搭建 ----
    def _build_toolbar(self):
        bar = ttk.Frame(self.root, padding=6)
        bar.pack(fill=tk.X)

        ttk.Label(bar, text="网卡接口:").pack(side=tk.LEFT)
        self.iface_var = tk.StringVar()
        self.iface_combo = ttk.Combobox(bar, textvariable=self.iface_var, width=45, state="readonly")
        self._load_interfaces()
        self.iface_combo.pack(side=tk.LEFT, padx=(4, 12))

        self.btn_start = ttk.Button(bar, text="开始捕获", command=self.start_capture)
        self.btn_start.pack(side=tk.LEFT, padx=4)
        self.btn_stop = ttk.Button(bar, text="停止捕获", command=self.stop_capture, state=tk.DISABLED)
        self.btn_stop.pack(side=tk.LEFT, padx=4)
        self.btn_clear = ttk.Button(bar, text="清空列表", command=self.clear_list)
        self.btn_clear.pack(side=tk.LEFT, padx=4)

    def _load_interfaces(self):
        """枚举本机网卡供选择；抓包失败常见原因就是选错了接口。"""
        try:
            ifaces = get_if_list()
            # 过滤掉 scapy 内部的 loopback 特殊接口名，保留常规接口
            ifaces = [i for i in ifaces if not i.startswith("\\Device\\NpcapLoopback")]
            names = []
            for i in ifaces:
                addr = get_if_addr(i)
                names.append("%s [%s]" % (i, addr) if addr and addr != "127.0.0.1" else i)
            self.iface_combo["values"] = names
            if names:
                self.iface_combo.current(0)
        except Exception as e:
            self.iface_combo["values"] = []
            messagebox.showwarning("提示", "枚举网卡失败：%s" % e)

    def _build_filter_bar(self):
        """过滤栏：4 个输入框分别对应源/目的 MAC 与源/目的 IP，留空表示不过滤。"""
        bar = ttk.LabelFrame(self.root, text="数据包过滤（留空 = 不过滤，多条件之间为 AND 关系）", padding=6)
        bar.pack(fill=tk.X, padx=6)

        self.filter_vars = {}
        labels = [("源 MAC", "src_mac"), ("目的 MAC", "dst_mac"), ("源 IP", "src_ip"), ("目的 IP", "dst_ip")]
        for text, key in labels:
            ttk.Label(bar, text=text + ":").pack(side=tk.LEFT, padx=(8, 2))
            var = tk.StringVar()
            entry = ttk.Entry(bar, textvariable=var, width=19)
            entry.pack(side=tk.LEFT, padx=2)
            self.filter_vars[key] = var

        ttk.Button(bar, text="应用过滤", command=self._refresh_filter).pack(side=tk.LEFT, padx=10)

    def _refresh_filter(self):
        """点“应用过滤”时生效。提示已捕获的列表不会回溯重筛，只影响之后的显示。"""
        self.active_filter = make_filter(
            self.filter_vars["src_mac"].get(),
            self.filter_vars["dst_mac"].get(),
            self.filter_vars["src_ip"].get(),
            self.filter_vars["dst_ip"].get(),
        )

    def _build_packet_list(self):
        """上半部分：数据包列表（Treeview 表格）。"""
        frame = ttk.LabelFrame(self.root, text="捕获到的数据包", padding=4)
        frame.pack(fill=tk.BOTH, expand=True, padx=6, pady=4)

        columns = ("no", "time", "src_mac", "dst_mac", "proto", "src_ip", "dst_ip", "info")
        headers = ("序号", "时间", "源 MAC", "目的 MAC", "协议", "源 IP", "目的 IP", "信息")
        widths = (50, 90, 130, 130, 70, 110, 110, 220)

        self.tree = ttk.Treeview(frame, columns=columns, show="headings", height=12)
        for col, head, w in zip(columns, headers, widths):
            self.tree.heading(col, text=head)
            self.tree.column(col, width=w, anchor=tk.W)
        vsb = ttk.Scrollbar(frame, orient=tk.VERTICAL, command=self.tree.yview)
        self.tree.configure(yscrollcommand=vsb.set)
        self.tree.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        vsb.pack(side=tk.RIGHT, fill=tk.Y)
        # 点击某一行 → 在下方详情面板显示完整字段解析
        self.tree.bind("<<TreeviewSelect>>", self._on_select_packet)

    def _build_detail_panel(self):
        """下半部分：所选数据包的逐字段解析结果。"""
        frame = ttk.LabelFrame(self.root, text="数据包详情（点击上方列表中的任意一行查看）", padding=4)
        frame.pack(fill=tk.BOTH, expand=True, padx=6, pady=4)

        self.detail_text = tk.Text(frame, height=14, wrap=tk.WORD, state=tk.DISABLED,
                                   font=("Consolas", 10))
        vsb = ttk.Scrollbar(frame, orient=tk.VERTICAL, command=self.detail_text.yview)
        self.detail_text.configure(yscrollcommand=vsb.set)
        self.detail_text.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        vsb.pack(side=tk.RIGHT, fill=tk.Y)

    def _build_statusbar(self):
        self.status_var = tk.StringVar(value="就绪。请选择网卡后点击“开始捕获”（需要管理员权限）。")
        bar = ttk.Frame(self.root, relief=tk.SUNKEN, padding=(6, 2))
        bar.pack(fill=tk.X, side=tk.BOTTOM)
        ttk.Label(bar, textvariable=self.status_var).pack(side=tk.LEFT)

    # ---- 捕获控制 ----
    def start_capture(self):
        if self.capture_thread and self.capture_thread.is_alive():
            return
        iface_raw = self.iface_var.get()
        if not iface_raw:
            messagebox.showwarning("提示", "请先选择一个网卡接口。")
            return
        # 界面显示成 “接口名 [IP]”，传给 scapy 时取回原始接口名
        iface = iface_raw.split(" [")[0]

        self._refresh_filter()          # 让当前过滤栏的值立即生效
        self.stop_event.clear()
        self.capture_thread = threading.Thread(
            target=self._capture_worker, args=(iface,), daemon=True)
        self.capture_thread.start()

        self.btn_start.config(state=tk.DISABLED)
        self.btn_stop.config(state=tk.NORMAL)
        self.status_var.set("正在捕获：%s  (已捕获 %d 个包)" % (iface_raw, self.packet_count))

    def stop_capture(self):
        """置位停止标志。scapy 的 stop_filter 会在收到下一个包后安全退出。"""
        self.stop_event.set()
        self.btn_start.config(state=tk.NORMAL)
        self.btn_stop.config(state=tk.DISABLED)
        self.status_var.set("已停止。共捕获 %d 个包。" % self.packet_count)

    def clear_list(self):
        self.tree.delete(*self.tree.get_children())
        self._set_detail("")
        self.packet_count = 0
        self.displayed_count = 0

    # ---- 抓包后台线程 ----
    def _capture_worker(self, iface):
        """在子线程中调用 scapy 的 sniff()。

        prn 回调把每个包放入队列；stop_filter 检测停止标志。
        所有异常都通过队列报告给主线程，避免子线程静默崩溃（健壮性要求）。
        """
        try:
            sniff(
                iface=iface,
                prn=self._enqueue_packet,
                store=False,                       # 不在内存中堆积历史包
                stop_filter=lambda _: self.stop_event.is_set(),
            )
            self.packet_queue.put(("done", None))
        except Exception as e:
            self.packet_queue.put(("error", str(e)))

    def _enqueue_packet(self, pkt):
        """sniff 的回调：解析 + 过滤 + 入队。注意这里运行在抓包线程。"""
        try:
            if Ether not in pkt:
                return
            # 应用 MAC/IP 过滤规则
            if hasattr(self, "active_filter") and not self.active_filter(pkt):
                return

            proto, summary, sections = parse_packet(pkt)
            with pkts_lock:
                self.packet_count += 1
                item = {
                    "no": self.packet_count,
                    "time": time.strftime("%H:%M:%S"),
                    "src_mac": pkt[Ether].src,
                    "dst_mac": pkt[Ether].dst,
                    "proto": proto,
                    "src_ip": pkt[IP].src if IP in pkt else "-",
                    "dst_ip": pkt[IP].dst if IP in pkt else "-",
                    "info": summary,
                    "detail": format_detail(sections),
                }
            self.packet_queue.put(("packet", item))
        except Exception:
            # 单个包解析失败不影响整体捕获（容错性）
            pass

    # ---- 主线程定时刷新 ----
    def _poll_queue(self):
        """每 100ms 从队列取数据刷新界面（Tkinter 不是线程安全的，必须这样中转）。"""
        try:
            while True:
                kind, data = self.packet_queue.get_nowait()
                if kind == "packet" and data is not None:
                    self._add_row(data)
                elif kind == "error":
                    self.stop_capture()
                    messagebox.showerror("捕获出错",
                        "抓包出现错误：\n%s\n\n常见原因：\n"
                        "  1. 没有以管理员/root 身份运行；\n"
                        "  2. Windows 未安装 Npcap；\n"
                        "  3. 选择的网卡接口不对。" % data)
                    return
                elif kind == "done":
                    return
        except queue.Empty:
            pass
        if self.capture_thread and self.capture_thread.is_alive():
            self.status_var.set(self.status_var.get().rsplit("(已捕获", 1)[0]
                                + "(已捕获 %d 个包)" % self.packet_count)
        self.root.after(100, self._poll_queue)

    def _add_row(self, item):
        self.tree.insert("", tk.END, values=(
            item["no"], item["time"], item["src_mac"], item["dst_mac"],
            item["proto"], item["src_ip"], item["dst_ip"], item["info"]))
        self.detail_cache[item["no"]] = item["detail"]
        self.displayed_count += 1
        # 自动滚动到最新一行
        self.tree.see(self.tree.get_children()[-1])

    def _on_select_packet(self, _event):
        sel = self.tree.selection()
        if not sel:
            return
        values = self.tree.item(sel[0], "values")
        no = int(values[0])
        self._set_detail(self.detail_cache.get(no, ""))

    def _set_detail(self, text):
        self.detail_text.config(state=tk.NORMAL)
        self.detail_text.delete("1.0", tk.END)
        self.detail_text.insert("1.0", text)
        self.detail_text.config(state=tk.DISABLED)

    def _on_close(self):
        self.stop_event.set()
        self.root.destroy()


# 多线程共享 packet_count 用的锁（简单保护计数）
pkts_lock = threading.Lock()


def main():
    if tk is None:
        raise SystemExit("缺少 tkinter 图形库。请使用 python.org 官方安装包安装 Python（默认自带 tkinter）。")
    root = tk.Tk()
    ProtocolAnalyzerApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()
