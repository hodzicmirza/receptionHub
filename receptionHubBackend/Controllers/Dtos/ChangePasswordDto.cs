using System;
using System.ComponentModel.DataAnnotations;

namespace receptionHubBackend.Controllers.Dtos;

public class ChangePasswordDto
{
    [Required(ErrorMessage = "The current password is required")]
    public string CurrentPassword { get; set; } = null!;

    [Required(ErrorMessage = "The new password is required")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "The new password must have at least 8 characters")]
    [RegularExpression(@"^(?=.*[A-Za-z])(?=.*\d).+$", ErrorMessage = "The password must contain at least one letter and one digit")]
    public string NewPassword { get; set; } = null!;

    [Required(ErrorMessage = "Password confirmation is required")]
    [Compare("NewPassword", ErrorMessage = "The passwords do not match")]
    public string ConfirmPassword { get; set; } = null!;
}
