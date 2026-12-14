using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Data.SqlClient;
using RigWorks.Application.Catalog;
using Microsoft.EntityFrameworkCore;

namespace RigWorks.Api;

public sealed class SelectionConflictFilter : IExceptionFilter
{
    public void OnException(ExceptionContext context)
    {
        var cause = context.Exception.GetBaseException();
        if (cause is not (DbUpdateConcurrencyException or SelectedComponentException) &&
            !(cause is SqlException { Number: 547 or 2601 or 2627 } sql &&
              sql.Message.Contains("BuildSelections", StringComparison.Ordinal))) return;

        context.Result = new ObjectResult(new ProblemDetails
        {
            Status = 409,
            Title = "Selection conflict",
            Detail = "Refresh the build and catalog. Selected products cannot be removed or moved to another category."
        }) { StatusCode = 409, ContentTypes = { "application/problem+json" } };
    }
}
