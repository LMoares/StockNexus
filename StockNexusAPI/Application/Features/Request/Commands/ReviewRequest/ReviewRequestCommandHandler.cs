using MediatR;
using Microsoft.EntityFrameworkCore;
using StockNexusAPI.Application.Common.Interfaces;
using StockNexusAPI.Application.Common.Exceptions;
using StockNexusAPI.Domain.Enums;
using StockNexusAPI.Infrastructure.Persistence;

namespace StockNexusAPI.Application.Features.Request.Commands.ReviewRequest
{
    public class ReviewRequestCommandHandler : IRequestHandler<ReviewRequestCommand, Unit>
    {
        private readonly ApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public ReviewRequestCommandHandler(ApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<Unit> Handle(ReviewRequestCommand request, CancellationToken token)
        {
            if (!_currentUserService.IsAuthenticated || !_currentUserService.UserId.HasValue)
            {
                throw new UnauthorizedAccessException("Only authenticated users can review requests.");
            }

            var managerId = _currentUserService.UserId.Value;
            var requests = _context.ProductRequests.Where(x => x.Id == request.RequestId);
            var decision = request.Approve ? RequestStatus.Approved : RequestStatus.Denied;
            var reviewedAt = DateTime.UtcNow;
            var updated = await requests
                .Where(x => x.ManagerId == managerId && x.Status == RequestStatus.Pending)
                .ExecuteUpdateAsync(update => update
                    .SetProperty(x => x.Status, decision)
                    .SetProperty(x => x.ManagerRemarks, request.Remarks)
                    .SetProperty(x => x.ReviewedAt, reviewedAt), token);

            if (updated != 0) return Unit.Value;

            var assignedManagerId = await requests.Select(x => (int?)x.ManagerId).SingleOrDefaultAsync(token);
            if (assignedManagerId == null) throw new KeyNotFoundException("Request not found.");
            if (assignedManagerId != managerId) throw new UnauthorizedAccessException("You are not authorized to review this request.");
            throw new ConflictException("This request has already been reviewed.");
        }
    }
}
