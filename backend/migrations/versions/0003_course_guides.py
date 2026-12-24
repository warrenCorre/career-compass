"""course guides"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "course_guides",
        sa.Column("course_id", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=10), nullable=False),
        sa.Column("content", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("model", sa.String(length=50), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("reviewed_by", sa.Uuid(), nullable=True),
        sa.ForeignKeyConstraint(
            ["course_id"],
            ["courses.id"],
            name=op.f("fk_course_guides_course_id_courses"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["reviewed_by"],
            ["admins.id"],
            name=op.f("fk_course_guides_reviewed_by_admins"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("course_id", "status", name=op.f("pk_course_guides")),
    )

    op.execute("ALTER TABLE course_guides ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    op.drop_table("course_guides")
