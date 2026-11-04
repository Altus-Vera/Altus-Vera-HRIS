using Microsoft.AspNetCore.Mvc;
using System.Text;

namespace AltuVera.HRIS.API.Controllers.v1;

[ApiController]
[Route("api/v1/analytics")]
public sealed class AnalyticsController : ControllerBase
{
    private const string OldSystemBase = "http://hris-test.cywix.com";

    // ── DynamicReports preview ───────────────────────────────────────────────
    [HttpGet("dynamic-reports/preview")]
    public ContentResult DynamicReportPreview(
        [FromQuery] string reportName,
        [FromQuery] string action = "Preview")
    {
        var targetUrl = $"{OldSystemBase}/DynamicReporting/Preview";
        var fields = BuildFilterFields(Request.Query, exclude: ["ReportName", "action"]);
        var html = BuildAutoPostForm(targetUrl, new Dictionary<string, string>
        {
            ["FileName"]              = $"DynamicReports/{reportName}.defx",
            ["ParentParameterNames"]  = "",
            ["submit"]                = action,
        }.Concat(fields).ToDictionary(k => k.Key, v => v.Value));

        return Content(html, "text/html");
    }

    // ── CodedReports preview ─────────────────────────────────────────────────
    [HttpGet("coded-reports/preview")]
    public ContentResult CodedReportPreview(
        [FromQuery] string reportName,
        [FromQuery] string action = "Preview")
    {
        var targetUrl = $"{OldSystemBase}/CodedReports/Criteria";
        var fields = BuildFilterFields(Request.Query, exclude: ["ReportName", "action"]);
        var html = BuildAutoPostForm(targetUrl, new Dictionary<string, string>
        {
            ["FileName"]        = $"Reports/{reportName}.cdefx",
            ["ReportClassName"] = $"HRIS.CustomizationContracts.Reports.{reportName}",
            ["ReportName"]      = reportName,
            ["submit"]          = action,
        }.Concat(fields).ToDictionary(k => k.Key, v => v.Value));

        return Content(html, "text/html");
    }

    // ── Helpers ──────────────────────────────────────────────────────────────
    private static IEnumerable<KeyValuePair<string, string>> BuildFilterFields(
        IQueryCollection query, string[] exclude)
    {
        foreach (var kv in query)
            if (!exclude.Contains(kv.Key) && !string.IsNullOrEmpty(kv.Value))
                yield return new KeyValuePair<string, string>(kv.Key, kv.Value!);
    }

    private static string BuildAutoPostForm(string action, Dictionary<string, string> fields)
    {
        var sb = new StringBuilder();
        sb.AppendLine("<!DOCTYPE html><html><head><meta charset='utf-8'>");
        sb.AppendLine("<style>body{margin:0;background:#1a1f2e;display:flex;align-items:center;");
        sb.AppendLine("justify-content:center;min-height:100vh;font-family:sans-serif;color:#94a3b8;}");
        sb.AppendLine(".msg{text-align:center}.spinner{width:40px;height:40px;border:3px solid #334155;");
        sb.AppendLine("border-top-color:#3b82f6;border-radius:50%;animation:spin 0.8s linear infinite;");
        sb.AppendLine("margin:0 auto 16px}@keyframes spin{to{transform:rotate(360deg)}}</style></head><body>");
        sb.AppendLine("<div class='msg'><div class='spinner'></div><p>Loading report…</p></div>");
        sb.AppendLine($"<form id='f' method='POST' action='{action}'>");
        foreach (var kv in fields)
            sb.AppendLine($"<input type='hidden' name='{kv.Key}' value='{kv.Value?.Replace("'", "&#39;")}'>");
        sb.AppendLine("</form>");
        sb.AppendLine("<script>document.getElementById('f').submit();</script>");
        sb.AppendLine("</body></html>");
        return sb.ToString();
    }
}
