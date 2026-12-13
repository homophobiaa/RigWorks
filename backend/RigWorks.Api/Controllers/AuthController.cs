using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using RigWorks.Infrastructure.Identity;

namespace RigWorks.Api.Controllers;

[ApiController]
[Route("api/auth")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AuthController(IAntiforgery antiforgery) : ControllerBase
{
    [HttpGet("csrf")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public IActionResult Csrf()
    {
        var tokens = antiforgery.GetAndStoreTokens(HttpContext);
        Response.Cookies.Append("XSRF-TOKEN", tokens.RequestToken!, new CookieOptions
        {
            HttpOnly = false,
            Secure = true,
            SameSite = SameSiteMode.Lax,
            Path = "/"
        });
        return NoContent();
    }

    [HttpPost("register")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(409, "application/problem+json")]
    public async Task<IActionResult> Register(Credentials request, [FromServices] AccountRegistration registration,
        CancellationToken ct)
    {
        if (User.Identity?.IsAuthenticated == true)
            return Problem(statusCode: 409, title: "Sign out before registering another account.");

        var result = await registration.RegisterAsync(request.Email, request.Password, ct);
        if (result.Succeeded) return NoContent();

        if (result.Errors.Any(error => error.Code is "DuplicateEmail" or "DuplicateUserName"))
            return Problem(statusCode: 409, title: "An account already uses this email address.");

        foreach (var error in result.Errors)
        {
            var field = error.Code.StartsWith("Password", StringComparison.Ordinal) ? "password" : "email";
            ModelState.AddModelError(field, error.Description);
        }
        return ValidationProblem(ModelState);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(409, "application/problem+json")]
    public async Task<IActionResult> Login(Credentials request, [FromServices] SignInManager<ApplicationUser> signIn)
    {
        if (User.Identity?.IsAuthenticated == true)
            return Problem(statusCode: 409, title: "Sign out before signing in again.");

        var result = await signIn.PasswordSignInAsync(request.Email, request.Password,
            isPersistent: false, lockoutOnFailure: true);
        if (!result.Succeeded)
            return Problem(statusCode: 401, title: "Sign-in failed. Check your credentials or try again later.");

        // SignInManager updates HttpContext.User. Issue a request token for that principal.
        return Csrf();
    }

    [HttpPost("logout")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    public async Task<IActionResult> Logout([FromServices] SignInManager<ApplicationUser> signIn)
    {
        await signIn.SignOutAsync();
        HttpContext.User = new ClaimsPrincipal(new ClaimsIdentity());
        return Csrf();
    }

    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType<CurrentUserResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    public ActionResult<CurrentUserResponse> Me() => Ok(new CurrentUserResponse(
        User.FindFirstValue(ClaimTypes.NameIdentifier)!,
        User.Identity!.Name!,
        User.FindAll(ClaimTypes.Role).Select(claim => claim.Value).ToArray()));
}

public sealed class Credentials
{
    private string email = "";

    [Required, EmailAddress, MaxLength(256)]
    public required string Email { get => email; init => email = value?.Trim() ?? ""; }

    [Required, MaxLength(128)]
    public required string Password { get; init; }
}

public sealed record CurrentUserResponse(string Id, string UserName, string[] Roles);
