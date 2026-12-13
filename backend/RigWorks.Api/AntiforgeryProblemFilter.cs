using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Core.Infrastructure;
using Microsoft.AspNetCore.Mvc.Filters;

namespace RigWorks.Api;

// Give clients a stable distinction between a stale request token and field validation.
public sealed class AntiforgeryProblemFilter : IAlwaysRunResultFilter
{
    public void OnResultExecuting(ResultExecutingContext context)
    {
        if (context.Result is not IAntiforgeryValidationFailedResult) return;

        var problem = new ValidationProblemDetails(new Dictionary<string, string[]>
        {
            ["csrf"] = ["Refresh request protection and try again."]
        })
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "Request protection failed."
        };
        context.Result = new BadRequestObjectResult(problem) { ContentTypes = { "application/problem+json" } };
    }

    public void OnResultExecuted(ResultExecutedContext context) { }
}
