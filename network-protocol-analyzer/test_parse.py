# -*- coding: utf-8 -*-
"""解析与过滤逻辑的自测脚本：构造已知数据包，验证解析结果是否符合预期。"""

from scapy.all import Ether, IP, ICMP, TCP, ARP, RandShort

from sniffer import parse_packet, format_detail, make_filter

PASS, FAIL = "[通过]", "[失败]"
results = []


def check(name, cond):
    results.append((name, cond))
    print("%s %s" % (PASS if cond else FAIL, name))


# ---------- 1. ICMP 回显请求 (ping) ----------
p1 = Ether(dst="aa:bb:cc:dd:ee:ff", src="11:22:33:44:55:66") / IP(src="192.168.1.10", dst="192.168.1.1") / ICMP(type=8, code=0, id=0x1234, seq=5)
proto, summary, sections = parse_packet(p1)
detail = format_detail(sections)
check("回显请求：协议识别为 ICMP", proto == "ICMP")
check("回显请求：类型解析为 8", "类型 (Type)" in detail and "8" in detail)
check("回显请求：摘要包含 ICMP类型=8", "ICMP类型=8" in summary)

# ---------- 2. ICMP 回显应答 ----------
p2 = Ether() / IP(src="192.168.1.1", dst="192.168.1.10") / ICMP(type=0, code=0, id=0x1234, seq=5)
_, summary2, _ = parse_packet(p2)
check("回显应答：类型解析为 0", "ICMP类型=0" in summary2)

# ---------- 3. ICMP 超时 (TTL 耗尽) ----------
p3 = Ether() / IP(src="10.0.0.1", dst="8.8.8.8", ttl=1) / ICMP(type=11, code=0)
_, summary3, sec3 = parse_packet(p3)
d3 = format_detail(sec3)
check("超时：类型解析为 11", "ICMP类型=11" in summary3)
check("超时：代码含义为 TTL 超时", "TTL 超时" in d3)

# ---------- 4. ICMP 目的不可达 ----------
p4 = Ether() / IP(src="192.168.1.1", dst="192.168.1.10") / ICMP(type=3, code=1)
_, summary4, sec4 = parse_packet(p4)
d4 = format_detail(sec4)
check("目的不可达：类型解析为 3", "ICMP类型=3" in summary4)
check("目的不可达：代码含义为主机不可达", "主机不可达" in d4)

# ---------- 5. Ethernet 字段解析 ----------
_, _, sec5 = parse_packet(p1)
d5 = format_detail(sec5)
check("Ethernet：源 MAC 正确", "11:22:33:44:55:66" in d5)
check("Ethernet：目的 MAC 正确", "aa:bb:cc:dd:ee:ff" in d5)
check("Ethernet：帧类型为 0x0800 IPv4", "0x0800" in d5)

# ---------- 6. IP 首部字段解析 ----------
ip_pkt = Ether() / IP(src="1.2.3.4", dst="5.6.7.8", ttl=64, id=0xABCD)
_, _, sec6 = parse_packet(ip_pkt)
d6 = format_detail(sec6)
for kw in ["版本", "首部长度", "总长度", "标识", "片偏移", "生存时间", "协议 (Protocol)", "校验和"]:
    check("IP 首部包含字段：%s" % kw, kw in d6)
check("IP：TTL=64 正确", "64" in d6)
check("IP：源地址正确", "1.2.3.4" in d6)

# ---------- 7. 过滤功能 ----------
f_src_mac = make_filter("11:22:33:44:55:66", "", "", "")
check("过滤：源 MAC 匹配通过", f_src_mac(p1) is True)
check("过滤：源 MAC 不匹配拒绝", f_src_mac(p2) is False)

f_src_ip = make_filter("", "", "192.168.1.10", "")
check("过滤：源 IP 匹配通过", f_src_ip(p1) is True)
check("过滤：源 IP 不匹配拒绝", f_src_ip(p2) is False)

f_both = make_filter("", "aa:bb:cc:dd:ee:ff", "192.168.1.10", "192.168.1.1")
check("过滤：MAC+IP 组合条件通过", f_both(p1) is True)

f_empty = make_filter("", "", "", "")
check("过滤：条件全空 = 不过滤", f_empty(p4) is True)

# ---------- 8. 健壮性：非 IP 包（ARP）不应崩溃 ----------
_, summary8, sec8 = parse_packet(Ether() / ARP())
check("健壮性：ARP 包也能解析出 Ethernet 层", len(sec8) >= 1)

tcp_pkt = Ether() / IP(src="10.0.0.2", dst="10.0.0.3") / TCP(sport=12345, dport=80)
proto9, _, _ = parse_packet(tcp_pkt)
check("健壮性：TCP 包协议识别为 TCP", proto9 == "TCP")

# ---------- 汇总 ----------
ok = sum(1 for _, c in results if c)
print("\n===== 测试结果：%d/%d 通过 =====" % (ok, len(results)))
if ok != len(results):
    raise SystemExit(1)
