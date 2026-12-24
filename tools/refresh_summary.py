"""Print the last refresh report as Markdown for the GitHub Actions run summary."""
import json,sys
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
def main():
    report=json.loads((ROOT/'data/crawl_report.json').read_text(encoding='utf-8'))
    print('## 優惠券資料更新\n')
    print('- 讀取時間（UTC）：'+str(report.get('fetchedAt')))
    print('- 狀態：'+str(report.get('status')))
    print('- 優惠碼：'+str(report.get('uniqueCodes'))+'　'+json.dumps(report.get('byBrand',{}),ensure_ascii=False)+'　'+json.dumps(report.get('byStatus',{}),ensure_ascii=False))
    print('\n| 來源 | 狀態 | 筆數 | 最後成功 | 錯誤 |\n| --- | --- | --- | --- | --- |')
    for s in report.get('sources',[]):
        print('| '+' | '.join(str(x).replace('|','/') for x in [s.get('sourcePublisher'),s.get('status'),s.get('parsedCount'),s.get('lastSuccessAt'),s.get('errorSummary') or ''])+' |')
    for key,label in [('kfcDescriptions','肯德基官方餐點說明'),('pizzahutLookup','必勝客官方查碼')]:
        part=report.get(key)
        if part:print('\n- '+label+'：查詢 '+str(part.get('queried'))+'、沿用 '+str(part.get('reused'))+'　'+json.dumps(part.get('byStatus',{}),ensure_ascii=False))

if __name__=='__main__':
    try:main()
    except Exception as err: # The summary is informational; it must not fail the run.
        print('無法產生更新摘要：'+str(err)[:200]);sys.exit(0)
