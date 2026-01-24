import json
import argparse
import sys
from pathlib import Path
from typing import List, Dict, Any

def locate_file(path: Path) -> Path:
    if path.exists():
        return path
    # 尝试脚本目录和 data 子目录
    script_dir = Path(__file__).parent
    candidates = [
        script_dir / path,
        script_dir / 'data' / path,
        Path.cwd() / path,
        Path.cwd() / 'data' / path,
    ]
    for p in candidates:
        if p.exists():
            return p
    return path  # 返回原始（不存在）以便后续报错

def clean_historical_data(input_file: str, output_file: str, threshold_days: int = 7):
    # 1. 路径解析
    input_path = locate_file(Path(input_file))
    output_path = Path(output_file)
    if not input_path.exists():
        print(f"❌ 无法找到输入文件: {input_file}")
        print(f"已尝试路径: {input_path}")
        return 1

    # 2. 加载原始数据
    try:
        with open(input_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except json.JSONDecodeError as e:
        print(f"❌ JSON 解析失败: {e}")
        return 1
    except Exception as e:
        print(f"❌ 读取文件失败: {e}")
        return 1

    # 验证数据格式
    if not isinstance(data, list):
        print("❌ 数据格式错误：期望的顶层类型为列表 (list)。")
        return 1

    # 将天数转换为秒 (1天 = 86400秒)
    threshold_seconds = threshold_days * 86400
    cleaned_data: List[Dict[str, Any]] = []

    if not data:
        print("数据为空，请检查文件。")
        return 1

    # 预处理：确保每个点有 time 字段且为整数（尝试转换）
    normalized: List[Dict[str, Any]] = []
    for idx, item in enumerate(data):
        if not isinstance(item, dict):
            print(f"⚠️ 跳过非对象条目，索引: {idx}")
            continue
        if 'time' not in item:
            print(f"⚠️ 条目缺少 time 字段，索引: {idx}，跳过")
            continue
        t = item['time']
        try:
            # 支持字符串数字、浮点数等转为整数秒
            t_int = int(float(t))
        except Exception:
            print(f"⚠️ 无法解析 time 字段为数字，索引: {idx}，值: {t}，跳过")
            continue
        # 保持原始其他字段
        new_item = dict(item)
        new_item['time'] = t_int
        normalized.append(new_item)

    if not normalized:
        print("❌ 经过规范化后没有可用数据，退出。")
        return 1

    # 2. 核心清洗逻辑（保留第一个点作为基准，遇到断层则截断）
    cleaned_data.append(normalized[0])

    for i in range(1, len(normalized)):
        time_diff = normalized[i]['time'] - normalized[i-1]['time']
        if time_diff > threshold_seconds:
            print(f"⚠️ 发现巨大断层！索引: {i}")
            print(f"   中断时长: {time_diff / 86400:.2f} 天")
            print("   为了保持回放连续性，脚本将在此处截断。")
            break
        cleaned_data.append(normalized[i])

    # 3. 保存清洗后的数据（确保输出目录存在）
    try:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(cleaned_data, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"❌ 保存文件失败: {e}")
        return 1

    print(f"\n✅ 清洗完成！")
    print(f"原始条数: {len(data)}")
    print(f"规范化后条数: {len(normalized)}")
    print(f"保留条数: {len(cleaned_data)}")
    print(f"清洗后的数据已保存至: {output_path.resolve()}")
    return 0

def main():
    parser = argparse.ArgumentParser(description="清洗历史行情数据（截断长时间断层）")
    parser.add_argument("-i", "--input", type=str, default="historical_data.json", help="输入 JSON 文件路径（默认: historical_data.json）")
    parser.add_argument("-o", "--output", type=str, default="historical_data_cleaned.json", help="输出 JSON 文件路径（默认: historical_data_cleaned.json）")
    parser.add_argument("-t", "--threshold", type=int, default=7, help="断层阈值（天），超过此值将截断，默认 7 天")
    args = parser.parse_args()

    code = clean_historical_data(args.input, args.output, args.threshold)
    sys.exit(code)

if __name__ == "__main__":
    main()